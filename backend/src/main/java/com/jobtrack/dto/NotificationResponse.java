package com.jobtrack.dto;

import com.jobtrack.enums.NotificationType;
import java.time.LocalDateTime;

public record NotificationResponse(
    Long id,
    String title,
    String message,
    NotificationType type,
    Long referenceId,
    boolean read,
    LocalDateTime createdAt
) {}
