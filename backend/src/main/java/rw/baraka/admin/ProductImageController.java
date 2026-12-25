package rw.baraka.admin;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import rw.baraka.auth.AuthUser;
import rw.baraka.common.ApiException;
import rw.baraka.common.ApiResponse;
import rw.baraka.common.Audit;
import rw.baraka.common.Db;

/**
 * Gallery photos for one product, stored in the existing product_images table.
 * Permission-checked and audited like the other admin resources.
 * The main product photo stays on products.image_url; these photos come after it.
 */
@RestController
@RequestMapping("/api/v1/admin/resources/products/{productId}/images")
public class ProductImageController {
    /** Upper limit of gallery photos per product. */
    private static final int MAX_IMAGES = 12;
    private static final Pattern REMOTE = Pattern.compile("^https?://\\S+$");
    /** URLs returned by POST /api/v1/admin/images. */
    private static final Pattern UPLOADED = Pattern.compile("^/api/v1/public/images/[A-Za-z0-9._-]+$");

    private final Db db;
    private final Audit audit;

    public ProductImageController(Db db, Audit audit) {
        this.db = db;
        this.audit = audit;
    }

    @GetMapping
    public ApiResponse<List<Map<String, Object>>> list(@PathVariable long productId, @AuthenticationPrincipal AuthUser user) {
        require(user, "PRODUCT_READ");
        product(productId);
        return ApiResponse.ok(db.list("SELECT id,product_id,url,sort_order FROM product_images WHERE product_id=? ORDER BY sort_order,id", productId));
    }

    @PostMapping
    @Transactional
    public ApiResponse<Map<String, Object>> add(@PathVariable long productId, @AuthenticationPrincipal AuthUser user,
                                               @RequestBody Map<String, Object> body) {
        require(user, "PRODUCT_UPDATE");
        product(productId);
        if (body == null) throw ApiException.bad("Nothing to save");
        String url = url(body.get("url"));
        Long count = db.value(Long.class, "SELECT count(*) FROM product_images WHERE product_id=?", productId);
        if (count != null && count >= MAX_IMAGES) throw ApiException.bad("A product can have at most " + MAX_IMAGES + " gallery photos");
        Integer order = order(body.get("sortOrder"));
        if (order == null) {
            Integer next = db.value(Integer.class, "SELECT COALESCE(MAX(sort_order),-1)+1 FROM product_images WHERE product_id=?", productId);
            order = next == null ? 0 : next;
        }
        Long id = db.value(Long.class, "INSERT INTO product_images(product_id,url,sort_order) VALUES(?,?,?) RETURNING id",
                productId, url, order);
        Map<String, Object> saved = image(id, productId);
        audit.log(user.id(), "CREATE", "product_images", id, null, saved);
        return ApiResponse.ok(saved);
    }

    @PutMapping("/order")
    @Transactional
    public ApiResponse<List<Map<String, Object>>> reorder(@PathVariable long productId, @AuthenticationPrincipal AuthUser user,
                                                         @RequestBody Map<String, Object> body) {
        require(user, "PRODUCT_UPDATE");
        product(productId);
        Object raw = body == null ? null : body.get("ids");
        if (!(raw instanceof List<?> list) || list.isEmpty()) throw ApiException.bad("Send the photo ids in the new order");
        List<Long> ids = new ArrayList<>();
        for (Object v : list) {
            if (!(v instanceof Number n) || n.longValue() <= 0) throw ApiException.bad("Photo ids must be positive numbers");
            ids.add(n.longValue());
        }
        if (new HashSet<>(ids).size() != ids.size()) throw ApiException.bad("Each photo can appear only once");
        List<Long> existing = db.list("SELECT id FROM product_images WHERE product_id=? ORDER BY sort_order,id", productId)
                .stream().map(r -> ((Number) r.get("id")).longValue()).toList();
        Set<Long> wanted = new HashSet<>(ids);
        if (ids.size() != existing.size() || !wanted.equals(new HashSet<>(existing))) {
            throw ApiException.bad("The photo list is out of date. Reload the product and try again");
        }
        Map<String, Object> before = Map.of("ids", existing);
        for (int i = 0; i < ids.size(); i++) {
            db.update("UPDATE product_images SET sort_order=? WHERE id=? AND product_id=?", i, ids.get(i), productId);
        }
        List<Map<String, Object>> after = db.list("SELECT id,product_id,url,sort_order FROM product_images WHERE product_id=? ORDER BY sort_order,id", productId);
        audit.log(user.id(), "REORDER", "product_images", productId, before, after);
        return ApiResponse.ok(after);
    }

    @PutMapping("/{imageId}")
    @Transactional
    public ApiResponse<Map<String, Object>> update(@PathVariable long productId, @PathVariable long imageId,
                                                  @AuthenticationPrincipal AuthUser user, @RequestBody Map<String, Object> body) {
        require(user, "PRODUCT_UPDATE");
        product(productId);
        Map<String, Object> before = image(imageId, productId);
        if (body == null) throw ApiException.bad("Nothing to save");
        List<String> cols = new ArrayList<>();
        List<Object> args = new ArrayList<>();
        if (body.containsKey("url")) {
            cols.add("url=?");
            args.add(url(body.get("url")));
        }
        if (body.containsKey("sortOrder")) {
            cols.add("sort_order=?");
            args.add(requireOrder(body.get("sortOrder")));
        }
        if (cols.isEmpty()) throw ApiException.bad("Nothing to save");
        args.add(imageId);
        args.add(productId);
        db.update("UPDATE product_images SET " + String.join(",", cols) + " WHERE id=? AND product_id=?", args.toArray());
        Map<String, Object> after = image(imageId, productId);
        audit.log(user.id(), "UPDATE", "product_images", imageId, before, after);
        return ApiResponse.ok(after);
    }

    @DeleteMapping("/{imageId}")
    @Transactional
    public ApiResponse<Void> remove(@PathVariable long productId, @PathVariable long imageId,
                                    @AuthenticationPrincipal AuthUser user) {
        require(user, "PRODUCT_UPDATE");
        product(productId);
        Map<String, Object> before = image(imageId, productId);
        db.update("DELETE FROM product_images WHERE id=? AND product_id=?", imageId, productId);
        audit.log(user.id(), "DELETE", "product_images", imageId, before, null);
        return ApiResponse.done("Photo removed");
    }

    private void product(long productId) {
        db.one("SELECT id FROM products WHERE id=?", productId);
    }

    private Map<String, Object> image(long imageId, long productId) {
        Map<String, Object> row = db.one("SELECT id,product_id,url,sort_order FROM product_images WHERE id=?", imageId);
        if (((Number) row.get("productId")).longValue() != productId) throw ApiException.notFound();
        return row;
    }

    private static String url(Object v) {
        String s = v == null ? null : String.valueOf(v).trim();
        if (s == null || s.isEmpty()) throw ApiException.bad("Image URL is required");
        if (s.length() > 1000) throw ApiException.bad("Image URL is too long");
        if (!REMOTE.matcher(s).matches() && !UPLOADED.matcher(s).matches()) {
            throw ApiException.bad("Image URL must start with http:// or https://, or be an uploaded photo");
        }
        return s;
    }

    private static Integer order(Object v) {
        if (v == null || String.valueOf(v).isBlank()) return null;
        return requireOrder(v);
    }

    private static Integer requireOrder(Object v) {
        if (v instanceof Number n) {
            double d = n.doubleValue();
            if (d < 0 || d > 10_000) throw ApiException.bad("Photo position must be a whole number from 0 to 10000");
            return (int) d;
        }
        try {
            int n = Integer.parseInt(String.valueOf(v).trim());
            if (n < 0 || n > 10_000) throw ApiException.bad("Photo position must be a whole number from 0 to 10000");
            return n;
        } catch (NumberFormatException e) {
            throw ApiException.bad("Photo position must be a whole number from 0 to 10000");
        }
    }

    private static void require(AuthUser user, String permission) {
        if (user == null || permission == null || !user.can(permission)) throw ApiException.forbidden();
    }
}
