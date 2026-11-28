package com.example.petstore.runtime;

public class APIError extends RuntimeException {
  private static final long serialVersionUID = 1L;

  private final int statusCode;
  private final byte[] body;
  private final transient Object payload;

  public APIError(String message, int statusCode, byte[] body, Throwable cause) {
    this(message, statusCode, body, null, cause);
  }

  public APIError(String message, int statusCode, byte[] body, Object payload, Throwable cause) {
    super(message, cause);
    this.statusCode = statusCode;
    this.body = body;
    this.payload = payload;
  }

  /** HTTP status, or 0 for transport and decoding failures. */
  public int statusCode() {
    return statusCode;
  }

  public byte[] body() {
    return body;
  }

  /**
   * The body decoded as the type the spec declares for this status (e.g. {@code Error}), or null
   * when it declares none or decoding failed.
   */
  public Object payload() {
    return payload;
  }

  /** {@link #payload()} as {@code type}, or null when it is something else. */
  public <T> T payload(Class<T> type) {
    return type.isInstance(payload) ? type.cast(payload) : null;
  }

  public static APIError forStatus(int statusCode, byte[] body) {
    return forStatus(statusCode, body, null);
  }

  public static APIError forStatus(int statusCode, byte[] body, Object payload) {
    String kind =
        statusCode >= 400 && statusCode < 500
            ? "Client error"
            : statusCode >= 500 && statusCode < 600 ? "Server error" : "Unexpected status";
    return new APIError(kind + ": " + statusCode, statusCode, body, payload, null);
  }

  public static APIError transport(Throwable cause) {
    return new APIError("Transport failure: " + cause.getMessage(), 0, new byte[0], cause);
  }

  public static APIError decoding(Throwable cause) {
    return new APIError("Decoding failed: " + cause.getMessage(), 0, new byte[0], cause);
  }
}
