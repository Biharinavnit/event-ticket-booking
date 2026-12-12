const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

export function validateEmail(email) {
  const normalized = typeof email === "string" ? email.trim() : "";
  if (!normalized) {
    return "Email address is required";
  }
  if (!EMAIL_REGEX.test(normalized)) {
    return "Please enter a valid email address";
  }
  return "";
}

export function validatePassword(password) {
  if (typeof password !== "string" || !password) {
    return "Password is required";
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  }
  return "";
}

export function validateRegisterForm({ name, email, password, confirmPassword }) {
  const errors = {};
  const normalizedName = typeof name === "string" ? name.trim() : "";

  if (!normalizedName) {
    errors.name = "Full name is required";
  } else if (normalizedName.length > 100) {
    errors.name = "Name must be 100 characters or fewer";
  }

  const emailError = validateEmail(email);
  if (emailError) {
    errors.email = emailError;
  }

  const passwordError = validatePassword(password);
  if (passwordError) {
    errors.password = passwordError;
  }

  if (!confirmPassword) {
    errors.confirmPassword = "Please confirm your password";
  } else if (password !== confirmPassword) {
    errors.confirmPassword = "Passwords do not match";
  }

  return errors;
}

export function validateLoginForm({ email, password }) {
  const errors = {};

  const emailError = validateEmail(email);
  if (emailError) {
    errors.email = emailError;
  }

  if (typeof password !== "string" || !password) {
    errors.password = "Password is required";
  }

  return errors;
}

export function validateTicketCount(tickets, availableSeats) {
  const parsed = Number(tickets);
  if (!Number.isInteger(parsed) || parsed < 1) {
    return "Please select at least 1 ticket";
  }
  if (typeof availableSeats === "number" && parsed > availableSeats) {
    return `Only ${availableSeats} seat${availableSeats === 1 ? "" : "s"} available`;
  }
  return "";
}

export function validateSeatsInput(seats) {
  const raw = typeof seats === "string" ? seats.trim() : seats;
  const parsed = Number(raw);
  if (raw === "" || raw === null || raw === undefined) {
    return "Number of seats is required";
  }
  if (!Number.isInteger(parsed) || parsed < 1) {
    return "Seats must be a whole number of at least 1";
  }
  return "";
}

export function validateEventForm({
  event_code,
  title,
  venue,
  category,
  event_date,
  ticket_price,
  total_seats,
}) {
  const errors = {};

  if (typeof event_code !== "string" || !event_code.trim()) {
    errors.event_code = "Event code is required";
  } else if (event_code.trim().length > 50) {
    errors.event_code = "Event code must be 50 characters or fewer";
  }

  if (typeof title !== "string" || !title.trim()) {
    errors.title = "Event title is required";
  } else if (title.trim().length > 150) {
    errors.title = "Title must be 150 characters or fewer";
  }

  if (typeof venue !== "string" || !venue.trim()) {
    errors.venue = "Venue is required";
  } else if (venue.trim().length > 255) {
    errors.venue = "Venue must be 255 characters or fewer";
  }

  if (typeof category !== "string" || !category.trim()) {
    errors.category = "Please select a category";
  }

  const parsedDate = new Date(event_date);
  if (!event_date || Number.isNaN(parsedDate.getTime())) {
    errors.event_date = "Valid event date and time is required";
  } else if (parsedDate.getTime() <= Date.now()) {
    errors.event_date = "Event date must be in the future";
  }

  const priceRaw =
    typeof ticket_price === "string" ? ticket_price.trim() : ticket_price;
  const parsedPrice = Number(priceRaw);
  if (
    priceRaw === "" ||
    priceRaw === null ||
    priceRaw === undefined ||
    !Number.isFinite(parsedPrice) ||
    parsedPrice < 0
  ) {
    errors.ticket_price = "Ticket price must be a non-negative number";
  }

  const seatsError = validateSeatsInput(total_seats);
  if (seatsError) {
    errors.total_seats = seatsError;
  }

  return errors;
}
