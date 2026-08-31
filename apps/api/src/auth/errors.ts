export class AuthConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthConfigError";
  }
}

export class InvalidGoogleTokenError extends Error {
  constructor(message = "Ongeldig Google ID-token") {
    super(message);
    this.name = "InvalidGoogleTokenError";
  }
}

export class DomainNotAllowedError extends Error {
  constructor(message = "Dit Google-account hoort niet bij het toegestane bedrijfsdomein") {
    super(message);
    this.name = "DomainNotAllowedError";
  }
}

export class UnknownEmployeeError extends Error {
  constructor(message = "Geen medewerker-account bekend voor dit e-mailadres") {
    super(message);
    this.name = "UnknownEmployeeError";
  }
}
