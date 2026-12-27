package com.handcricket.arena.controller;

import com.handcricket.arena.ai.AIDifficulty;
import com.handcricket.arena.ai.AIProfileService;
import com.handcricket.arena.security.UserPrincipal;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/ai")
public class AIController {

    private final AIProfileService aiProfileService;

    public AIController(AIProfileService aiProfileService) {
        this.aiProfileService = aiProfileService;
    }

    @GetMapping("/difficulty")
    public ResponseEntity<List<Map<String, Object>>> getDifficulties() {
        List<Map<String, Object>> list = Arrays.stream(AIDifficulty.values()).map(d -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", d.name());
            m.put("label", d.getLabel());
            m.put("description", d.getDescription());
            m.put("tier", d.getTier());
            m.put("adaptationWeight", Math.round(d.getAdaptationWeight() * 100));
            m.put("explorationPct", Math.round(d.getExplorationEpsilon() * 100));
            m.put("accentColor", d.getAccentColor());
            return m;
        }).toList();
        return ResponseEntity.ok(list);
    }

    @GetMapping("/profile")
    public ResponseEntity<?> getProfile(@AuthenticationPrincipal UserPrincipal principal) {
        if (principal == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(aiProfileService.getProfileSummary(principal.getId()));
    }

    @GetMapping("/insights")
    public ResponseEntity<?> getInsights(@AuthenticationPrincipal UserPrincipal principal) {
        if (principal == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(aiProfileService.getInsights(principal.getId()));
    }

    @GetMapping("/statistics")
    public ResponseEntity<?> getStatistics(@AuthenticationPrincipal UserPrincipal principal) {
        if (principal == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(aiProfileService.getInsights(principal.getId()));
    }
}
