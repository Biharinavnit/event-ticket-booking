import { describe, expect, it } from "vitest";
import {
  validateEmail,
  validateEventForm,
  validateLoginForm,
  validateRegisterForm,
  validateSeatsInput,
  validateTicketCount,
} from "../src/utils/validators";

describe("Frontend Validators", () => {
  it("validates email and login form", () => {
    expect(validateEmail("")).toMatch(/required/i);
    expect(validateEmail("not-an-email")).toMatch(/valid email/i);
    expect(validateEmail("user@example.com")).toBe("");

    expect(validateLoginForm({ email: "bad", password: "" })).toEqual({
      email: "Please enter a valid email address",
      password: "Password is required",
    });
    expect(
      validateLoginForm({ email: "user@example.com", password: "secret" })
    ).toEqual({});
  });

  it("validates registration form including password match", () => {
    const errors = validateRegisterForm({
      name: "  ",
      email: "user@example.com",
      password: "123",
      confirmPassword: "456",
    });

    expect(errors.name).toBeTruthy();
    expect(errors.password).toMatch(/8 characters/);
    expect(errors.confirmPassword).toMatch(/match/i);

    expect(
      validateRegisterForm({
        name: "Anand",
        email: "anand@example.com",
        password: "Password123",
        confirmPassword: "Password123",
      })
    ).toEqual({});
  });

  it("validates ticket count and add-seats inputs", () => {
    expect(validateTicketCount(0, 5)).toMatch(/at least 1/i);
    expect(validateTicketCount(1.5, 5)).toMatch(/at least 1/i);
    expect(validateTicketCount(6, 5)).toMatch(/Only 5 seats/i);
    expect(validateTicketCount(2, 5)).toBe("");

    expect(validateSeatsInput("")).toMatch(/required/i);
    expect(validateSeatsInput(0)).toMatch(/at least 1/i);
    expect(validateSeatsInput(10.5)).toMatch(/whole number/i);
    expect(validateSeatsInput(50)).toBe("");
  });

  it("validates event creation/update payloads", () => {
    const invalid = validateEventForm({
      event_code: "",
      title: "",
      venue: "",
      category: "",
      event_date: "2000-01-01T10:00",
      ticket_price: -10,
      total_seats: 0,
    });

    expect(Object.keys(invalid)).toEqual(
      expect.arrayContaining([
        "event_code",
        "title",
        "venue",
        "category",
        "event_date",
        "ticket_price",
        "total_seats",
      ])
    );

    const valid = validateEventForm({
      event_code: "EVT-101",
      title: "Live Concert",
      venue: "Delhi",
      category: "concert",
      event_date: "2099-12-15T18:00",
      ticket_price: "499",
      total_seats: "100",
    });
    expect(valid).toEqual({});
  });
});
