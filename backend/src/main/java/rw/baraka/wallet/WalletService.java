package rw.baraka.wallet;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import rw.baraka.common.ApiException;
import rw.baraka.common.Db;

/**
 * Test wallet (TEST MONEY only). It never moves real money and is switched off on the live site
 * by TEST_WALLET_ENABLED=false. Balances can never go below zero (database check + conditional update).
 */
@Service
public class WalletService {
    private static final BigDecimal MIN_TOPUP = new BigDecimal("100");
    private static final BigDecimal MAX_TOPUP = new BigDecimal("1000000");

    private final Db db;
    private final boolean enabled;

    public WalletService(Db db, @Value("${app.wallet.test-enabled:false}") boolean enabled) {
        this.db = db;
        this.enabled = enabled;
    }

    public boolean isEnabled() {
        return enabled;
    }

    private void requireEnabled() {
        if (!enabled) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Test wallet is disabled on the live site.");
        }
    }

    public Map<String, Object> summary(long userId) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("enabled", enabled);
        if (!enabled) {
            out.put("balance", BigDecimal.ZERO);
            out.put("transactions", List.of());
            return out;
        }
        BigDecimal balance = db.value(BigDecimal.class, "SELECT coalesce((SELECT balance FROM wallets WHERE user_id=?),0)", userId);
        out.put("balance", balance == null ? BigDecimal.ZERO : balance);
        out.put("transactions", db.list("SELECT t.id,t.created_at,t.type,t.direction,t.amount,t.balance_after,t.reference,"
                + "t.note,t.order_id,o.number AS order_number FROM wallet_transactions t LEFT JOIN orders o ON o.id=t.order_id "
                + "WHERE t.user_id=? ORDER BY t.id DESC LIMIT 100", userId));
        return out;
    }

    @Transactional
    public Map<String, Object> topUp(long userId, BigDecimal amount, String key) {
        requireEnabled();
        if (amount == null) throw ApiException.bad("Enter an amount in RWF");
        if (amount.stripTrailingZeros().scale() > 0) throw ApiException.bad("Enter a whole number of RWF");
        if (amount.compareTo(MIN_TOPUP) < 0 || amount.compareTo(MAX_TOPUP) > 0) {
            throw ApiException.bad("Top up between RWF 100 and RWF 1,000,000 of test money");
        }
        String idem = "TOPUP:" + userId + ":" + (key == null ? "" : key.trim());
        if (key == null || key.isBlank()) throw ApiException.bad("Missing Idempotency-Key header");
        List<Map<String, Object>> existing = db.list("SELECT id,balance_after,amount,reference FROM wallet_transactions WHERE idempotency_key=?", idem);
        if (!existing.isEmpty()) {
            Map<String, Object> out = new LinkedHashMap<>();
            out.put("balance", balanceOf(userId));
            out.put("transaction", existing.get(0));
            out.put("repeated", true);
            return out;
        }
        db.update("INSERT INTO wallets(user_id) VALUES(?) ON CONFLICT DO NOTHING", userId);
        BigDecimal balance = db.value(BigDecimal.class, "SELECT balance FROM wallets WHERE user_id=? FOR UPDATE", userId);
        BigDecimal after = balance.add(amount);
        db.update("UPDATE wallets SET balance=?, updated_at=now() WHERE user_id=?", after, userId);
        String reference = "WT-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        db.update("INSERT INTO wallet_transactions(user_id,type,direction,amount,balance_after,reference,note,idempotency_key,created_by) "
                + "VALUES(?,?,?,?,?,?,?,?,?)", userId, "TOPUP", "CREDIT", amount, after, reference, "TEST MONEY top up", idem, userId);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("balance", after);
        out.put("reference", reference);
        out.put("repeated", false);
        return out;
    }

    /**
     * Pays a TEST_WALLET order from the wallet balance. Runs inside the checkout transaction, so a
     * failure (for example not enough money) leaves no order behind. Returns true when the order was paid.
     */
    @Transactional
    public boolean payOrder(long userId, long orderId, String orderNumber) {
        requireEnabled();
        Map<String, Object> o = db.one("SELECT id,number,total,status,payment_status,payment_method,customer_id "
                + "FROM orders WHERE id=? AND customer_id=? FOR UPDATE", orderId, userId);
        if (!"TEST_WALLET".equals(o.get("paymentMethod"))) return false;
        if ("PAID".equals(o.get("paymentStatus"))) return true;
        if (!"PENDING".equals(o.get("status"))) throw ApiException.bad("This order is not awaiting payment");
        BigDecimal total = (BigDecimal) o.get("total");
        db.update("INSERT INTO wallets(user_id) VALUES(?) ON CONFLICT DO NOTHING", userId);
        BigDecimal balance = db.value(BigDecimal.class, "SELECT balance FROM wallets WHERE user_id=? FOR UPDATE", userId);
        if (balance.compareTo(total) < 0) {
            throw ApiException.bad("Not enough test wallet balance. Top up your wallet or choose another payment method.");
        }
        int changed = db.update("UPDATE wallets SET balance=balance-?, updated_at=now() WHERE user_id=? AND balance>=?", total, userId, total);
        if (changed != 1) throw ApiException.bad("Not enough test wallet balance");
        BigDecimal after = balance.subtract(total);
        String number = String.valueOf(o.get("number"));
        db.update("INSERT INTO wallet_transactions(user_id,type,direction,amount,balance_after,reference,order_id,note,idempotency_key,created_by) "
                + "VALUES(?,?,?,?,?,?,?,?,?,?)", userId, "PAYMENT", "DEBIT", total, after, "WAL-" + number, orderId,
                "Order " + number + " paid with TEST MONEY", "ORDER:" + orderId, userId);
        Long paymentId = db.value(Long.class, "INSERT INTO payments(order_id,reference,method,amount) VALUES(?,?,?,?) RETURNING id",
                orderId, "WT-" + number, "TEST_WALLET", total);
        db.call("SELECT settle_payment(?,?)", paymentId, userId);
        return true;
    }

    private BigDecimal balanceOf(long userId) {
        BigDecimal b = db.value(BigDecimal.class, "SELECT coalesce((SELECT balance FROM wallets WHERE user_id=?),0)", userId);
        return b == null ? BigDecimal.ZERO : b;
    }

    /** Admin list of wallet transactions, filtered by permission at the controller. */
    public Map<String, Object> adminList(String q, String type, int page) {
        StringBuilder where = new StringBuilder("FROM wallet_transactions t JOIN users u ON u.id=t.user_id "
                + "LEFT JOIN orders o ON o.id=t.order_id WHERE 1=1");
        List<Object> args = new ArrayList<>();
        if (q != null && !q.isBlank()) {
            where.append(" AND (u.email ILIKE ? OR u.full_name ILIKE ? OR t.reference ILIKE ? OR coalesce(o.number,'') ILIKE ?)");
            String like = "%" + q.trim() + "%";
            for (int i = 0; i < 4; i++) args.add(like);
        }
        if (type != null && !type.isBlank()) {
            where.append(" AND t.type=?");
            args.add(type);
        }
        return db.page("SELECT t.id,t.created_at,t.type,t.direction,t.amount,t.balance_after,t.reference,t.note,t.order_id,"
                + "o.number AS order_number,u.id AS user_id,u.full_name,u.email", where.toString(), "t.id DESC", page, 30, args);
    }
}
