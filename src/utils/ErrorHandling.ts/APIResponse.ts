<<<<<<< HEAD
export class ApiResponse<T> {
  readonly success: boolean;

  constructor(
    readonly statusCode: number,
    readonly data: T,
    readonly message = "Success",
  ) {
    this.success = statusCode < 400;
  }
}
=======
class ApiResponse {
  constructor(statusCode, data, message = "Success") {
    this.statusCode = statusCode;
    this.data = data;
    this.message = message;
    this.success = statusCode < 400;
  }
}

export { ApiResponse };
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
