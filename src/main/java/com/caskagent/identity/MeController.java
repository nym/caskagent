package com.caskagent.identity;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class MeController {

    private final AppUserRepository users;

    public MeController(AppUserRepository users) {
        this.users = users;
    }

    @GetMapping("/me")
    public ResponseEntity<MeResponse> me(@AuthenticationPrincipal Long userId) {
        return users.findById(userId)
            .map(u -> ResponseEntity.ok(new MeResponse(u.getId(), u.getDisplayName())))
            .orElseGet(() -> ResponseEntity.status(404).build());
    }

    public record MeResponse(Long id, String displayName) {}
}
