import { render, screen } from "@testing-library/react";
import App from "./App";

test("renders auth buttons", () => {
  render(<App />);
  expect(screen.getByText(/log in/i)).toBeInTheDocument();
  expect(screen.getByText(/sign up/i)).toBeInTheDocument();
});
