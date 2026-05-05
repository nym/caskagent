package com.caskagent.publicpage;

import com.caskagent.asset.AssetRepository;
import com.caskagent.asset.AssetTypeMarketHistory;
import com.caskagent.asset.AssetTypeMarketHistoryRepository;
import com.caskagent.operation.AngelsShareService;
import com.google.zxing.BarcodeFormat;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.qrcode.QRCodeWriter;
import jakarta.servlet.http.HttpServletRequest;
import java.io.ByteArrayOutputStream;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.server.ResponseStatusException;

/**
 * Server-rendered public page for an asset (TASK-008). Spring Boot + Thymeleaf SSR
 * for SEO; the rest of the app is SPA. Only assets with {@code is_public=true} are reachable;
 * everything else 404s.
 */
@Controller
public class PublicAssetController {

    private final AssetRepository assets;
    private final AssetTypeMarketHistoryRepository marketHistory;
    private final AngelsShareService angelsShare;

    public PublicAssetController(AssetRepository assets,
                                 AssetTypeMarketHistoryRepository marketHistory,
                                 AngelsShareService angelsShare) {
        this.assets = assets;
        this.marketHistory = marketHistory;
        this.angelsShare = angelsShare;
    }

    @GetMapping("/a/{slug}")
    public String show(@PathVariable String slug, Model model, HttpServletRequest req) {
        var asset = assets.findBySlug(slug)
            .filter(a -> a.isPublic())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));

        var share = angelsShare.compute(asset.getId());
        List<AssetTypeMarketHistory> history =
            marketHistory.findByAssetTypeIdOrderByAsOfAsc(asset.getAssetType().getId());

        var canonical = req.getRequestURL().toString();

        model.addAttribute("asset", asset);
        model.addAttribute("kind", asset.getKind());
        model.addAttribute("title", asset.getTitle());
        model.addAttribute("poetry", asset.getPoetry());
        model.addAttribute("photoUrl", asset.getPhotoUrl());
        model.addAttribute("angelsShare", share.cumulativePct());
        model.addAttribute("lastRegaugeAt", share.lastRegaugeAt());
        model.addAttribute("marketHistory", history);
        model.addAttribute("canonicalUrl", canonical);
        model.addAttribute("qrUrl", "/a/" + slug + "/qr.png");
        return "public-asset";
    }

    @GetMapping(value = "/a/{slug}/qr.png", produces = MediaType.IMAGE_PNG_VALUE)
    public ResponseEntity<byte[]> qr(@PathVariable String slug, HttpServletRequest req) {
        var asset = assets.findBySlug(slug)
            .filter(a -> a.isPublic())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));

        var canonical = req.getScheme() + "://" + req.getHeader("host") + "/a/" + asset.getSlug();

        try {
            var matrix = new QRCodeWriter().encode(canonical, BarcodeFormat.QR_CODE, 256, 256);
            var out = new ByteArrayOutputStream();
            MatrixToImageWriter.writeToStream(matrix, "PNG", out);
            return ResponseEntity.ok().contentType(MediaType.IMAGE_PNG).body(out.toByteArray());
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "qr render failed", e);
        }
    }
}
