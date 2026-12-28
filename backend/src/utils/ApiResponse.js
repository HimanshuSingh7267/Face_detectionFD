export class ApiResponse {
  static success(res, statusCode = 200, message = 'Success', data = null) {
    const payload = {
      success: true,
      message,
    };
    if (data !== null) {
      payload.data = data;
    }
    return res.status(statusCode).json(payload);
  }
}
