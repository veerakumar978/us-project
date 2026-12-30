package com.nova5.unified.platform.web;

import java.util.List;

/** The one error format used by every endpoint. It never contains internal details. */
public record ApiError(String code, String message, List<FieldError> fieldErrors, String traceId) {

    public record FieldError(String field, String message) {}

    public static ApiError of(String code, String message) {
        return new ApiError(code, message, List.of(), TraceIdFilter.currentTraceId());
    }

    public static ApiError invalid(List<FieldError> errors) {
        return new ApiError(
                "VALIDATION_FAILED",
                "Check the highlighted fields.",
                errors,
                TraceIdFilter.currentTraceId());
    }
}
