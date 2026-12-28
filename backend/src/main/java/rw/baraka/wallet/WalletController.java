package rw.baraka.wallet;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.Map;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import rw.baraka.auth.AuthUser;
import rw.baraka.common.ApiException;
import rw.baraka.common.ApiResponse;
import rw.baraka.common.Audit;
import rw.baraka.notify.Notify;

@RestController
@RequestMapping("/api/v1")
public class WalletController {
    public record TopUp(@NotNull @DecimalMin("100") @DecimalMax("1000000") BigDecimal amount) {
    }

    private final WalletService wallet;
    private final Notify notify;
    private final Audit audit;

    public WalletController(WalletService wallet, Notify notify, Audit audit) {
        this.wallet = wallet;
        this.notify = notify;
        this.audit = audit;
    }

    @GetMapping("/wallet")
    public ApiResponse<Map<String, Object>> wallet(@AuthenticationPrincipal AuthUser user) {
        return ApiResponse.ok(wallet.summary(user.id()));
    }

    @PostMapping("/wallet/topup")
    public ApiResponse<Map<String, Object>> topUp(@Valid @RequestBody TopUp body, @RequestHeader("Idempotency-Key") String key,
                                                  @AuthenticationPrincipal AuthUser user) {
        Map<String, Object> result = wallet.topUp(user.id(), body.amount(), key);
        if (!Boolean.TRUE.equals(result.get("repeated"))) {
            audit.log(user.id(), "WALLET_TOPUP", "wallet", user.id(), null, Map.of("amount", body.amount()));
            Notify.Event e = notify.event("WALLET_TOPUP", Notify.Actor.of(user), "Test wallet topped up with TEST MONEY")
                    .status("CREDIT").link("/account?tab=wallet")
                    .row("Amount", "TEST MONEY RWF " + plain(body.amount()))
                    .row("New balance", "RWF " + plain(result.get("balance")));
            notify.user(e, user.id(), user.name(), user.email(), "CUSTOMER",
                    "Test wallet top up: RWF " + plain(body.amount()), "We added test money to your wallet. This is TEST MONEY and has no real value.");
        }
        return ApiResponse.ok(result);
    }

    @GetMapping("/admin/wallet-transactions")
    @PreAuthorize("hasAuthority('WALLET_VIEW')")
    public ApiResponse<Map<String, Object>> adminList(@RequestParam(defaultValue = "") String q,
            @RequestParam(defaultValue = "") String type, @RequestParam(defaultValue = "0") int page) {
        return ApiResponse.ok(wallet.adminList(q, type, page));
    }

    private static String plain(Object v) {
        if (v == null) return "0";
        return String.format("%,.0f", ((Number) v).doubleValue());
    }
}
