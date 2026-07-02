export class NotAuthenticatedError extends Error {
  statusCode = 401;

  constructor() {
    super('You are not authenticated. Please authenticate via the /auth endpoint.');
    this.name = 'NotAuthenticatedError';
  }
}

export class TrackerNotFoundError extends Error {
  statusCode = 404;

  constructor() {
    super(
      'Your tracker was not found. Please check if your tracker is online and check your tracker id.',
    );
    this.name = 'TrackerNotFoundError';
  }
}

export class InvalidTrackerIdError extends Error {
  statusCode = 400;

  constructor(message: string) {
    super(message);
    this.name = 'InvalidTrackerIdError';
  }
}

export class TractiveUpstreamError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = 'TractiveUpstreamError';
    this.statusCode = statusCode;
  }
}
