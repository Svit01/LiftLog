package com.liftlog.web;

import com.liftlog.dto.ErrorResponse;
import com.liftlog.service.ExerciseNotFoundException;
import com.liftlog.service.WorkoutNotFoundException;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.util.Comparator;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
// Handles API exceptions and returns appropriate error messages to the user.
@RestControllerAdvice
public class ApiExceptionHandler {

    private static final Logger log =
            LoggerFactory.getLogger(ApiExceptionHandler.class);

    private static final Pattern SET_FIELD =
            Pattern.compile("sets\\[(\\d+)]\\.?.*");

    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ErrorResponse invalidInput(MethodArgumentNotValidException ex) {

        List<String> details = ex.getBindingResult()
                .getFieldErrors()
                .stream()
                .sorted(Comparator.comparing(FieldError::getField))
                .map(ApiExceptionHandler::friendlyMessage)
                .distinct()
                .toList();

        return new ErrorResponse("Please check your input", details);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ErrorResponse unreadable(HttpMessageNotReadableException ex) {
        return ErrorResponse.of(
                "The request could not be read. Check the date (YYYY-MM-DD) and number formats."
        );
    }

    @ExceptionHandler({
            MissingServletRequestParameterException.class,
            MethodArgumentTypeMismatchException.class
    })
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ErrorResponse badParameter(Exception ex) {
        return ErrorResponse.of(
                "Missing or invalid parameter: " + ex.getMessage()
        );
    }

    @ExceptionHandler({
            WorkoutNotFoundException.class,
            ExerciseNotFoundException.class
    })
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public ErrorResponse notFound(RuntimeException ex) {
        return ErrorResponse.of(ex.getMessage());
    }

    @ExceptionHandler(NoResourceFoundException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public ErrorResponse noSuchPage(NoResourceFoundException ex) {
        return ErrorResponse.of("Not found: /" + ex.getResourcePath());
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    @ResponseStatus(HttpStatus.METHOD_NOT_ALLOWED)
    public ErrorResponse methodNotAllowed(
            HttpRequestMethodNotSupportedException ex) {

        return ErrorResponse.of(ex.getMessage());
    }

    @ExceptionHandler(Exception.class)
    @ResponseStatus(HttpStatus.INTERNAL_SERVER_ERROR)
    public ErrorResponse unexpected(Exception ex) {
        log.error("Unexpected error", ex);

        return ErrorResponse.of(
                "Something went wrong on the server. Please try again."
        );
    }

    static String friendlyMessage(FieldError error) {
        Matcher matcher = SET_FIELD.matcher(error.getField());

        if (matcher.matches()) {
            int setNumber = Integer.parseInt(matcher.group(1)) + 1;

            return "Set " + setNumber + ": " + error.getDefaultMessage();
        }

        return error.getDefaultMessage();
    }
}