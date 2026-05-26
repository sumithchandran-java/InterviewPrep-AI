package com.interviewprep.controller;

import com.interviewprep.dto.RevisionReminderDto;
import com.interviewprep.entity.User;
import com.interviewprep.service.AuthService;
import com.interviewprep.service.RevisionService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/revision")
public class RevisionController {

    private final RevisionService revisionService;
    private final AuthService authService;

    public RevisionController(RevisionService revisionService, AuthService authService) {
        this.revisionService = revisionService;
        this.authService = authService;
    }

    @GetMapping
    public ResponseEntity<List<RevisionReminderDto>> getPendingReminders() {
        User user = authService.getCurrentUser();
        return ResponseEntity.ok(revisionService.getPendingReminders(user));
    }

    @PostMapping("/{id}/complete")
    public ResponseEntity<RevisionReminderDto> completeRevision(@PathVariable Long id) {
        User user = authService.getCurrentUser();
        return ResponseEntity.ok(revisionService.completeRevision(id, user));
    }
}
