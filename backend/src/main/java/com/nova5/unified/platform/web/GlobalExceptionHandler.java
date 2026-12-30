package com.nova5.unified.platform.web;

import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/** Turns every failure into an {@link ApiError}. Details go to the log only. */
@RestControllerAdvice
class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(
            MethodArgumentNotValidException exception,
            HttpHeaders headers,
            HttpStatusCode status,
            WebRequest request) {
        List<ApiError.FieldError> errors =
                exception.getBindingResult().getFieldErrors().stream()
                        .map(e -> new ApiError.FieldError(e.getField(), e.getDefaultMessage()))
                        .toList();
        return ResponseEntity.badRequest().body(ApiError.invalid(errors));
    }

    @Override
    protected ResponseEntity<Object> handleExceptionInternal(
            Exception exception,
            Object body,
            HttpHeaders headers,
            HttpStatusCode status,
            WebRequest request) {
        if (status.is5xxServerError()) {
            log.error("Request failed", exception);
        }
        return ResponseEntity.status(status).headers(headers).body(describe(status));
    }

    /** Security exceptions belong to the security filters, which answer with 401 or 403. */
    @ExceptionHandler({AccessDeniedException.class, AuthenticationException.class})
    void passToSecurity(RuntimeException exception) {
        throw exception;
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<ApiError> unexpected(Exception exception) {
        log.error("Unexpected failure", exception);
        return ResponseEntity.internalServerError()
                .body(describe(HttpStatus.INTERNAL_SERVER_ERROR));
    }

    private static ApiError describe(HttpStatusCode status) {
        return switch (status.value()) {
            case 400 -> ApiError.of("BAD_REQUEST", "The request could not be understood.");
            case 404 -> ApiError.of("NOT_FOUND", "This item is not available.");
            case 405 -> ApiError.of("METHOD_NOT_ALLOWED", "This action is not supported here.");
            case 415 -> ApiError.of("UNSUPPORTED_FORMAT", "Send the request as JSON.");
            default ->
                    status.is5xxServerError()
                            ? ApiError.of("SERVER_ERROR", "Something went wrong. Try again.")
                            : ApiError.of("REQUEST_REFUSED", "The request was refused.");
        };
    }
}
