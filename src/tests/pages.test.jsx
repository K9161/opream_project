import { describe, expect, it } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { I18nProvider } from "../i18n";
import Students from "../pages/Students";
import CollegeAdmin from "../pages/CollegeAdmin";
import MyTraining from "../pages/MyTraining";
import MySchedule from "../pages/MySchedule";
import MyTasks from "../pages/MyTasks";
import MyResults from "../pages/MyResults";
import VerifyCertificate from "../pages/VerifyCertificate";
import CompanyDashboard from "../pages/CompanyDashboard";
import CompanyMentors from "../pages/CompanyMentors";
import MentorDashboard from "../pages/MentorDashboard";
import MentorTasks from "../pages/MentorTasks";

function renderPage(Component, route = "/") {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <I18nProvider>
        <Component />
      </I18nProvider>
    </MemoryRouter>,
  );
}

describe("screen smoke tests", () => {
  it.each([
    [Students, "Student management", "/students"],
    [CollegeAdmin, "Welcome back", "/college-admin"],
    [MyTraining, "My Training & Placement Overview", "/my-training"],
    [MySchedule, "My Schedule & Training Calendar", "/my-schedule"],
    [MyTasks, "My Tasks & Assignments", "/my-tasks"],
    [MyResults, "My Results & Academic Transcript", "/my-results"],
    [VerifyCertificate, "Verify Internship Certificate", "/verify"],
    [CompanyDashboard, "Company Overview & Internship Operations", "/company/dashboard"],
    [CompanyMentors, "Mentors Management", "/company/mentors"],
    [MentorDashboard, "Mentor Operations & Intern Supervision", "/mentor/dashboard"],
    [MentorTasks, "Grade Submission", "/mentor/tasks"],
  ])("renders %s with its heading", (Component, heading, route) => {
    renderPage(Component, route);
    expect(screen.getByText(new RegExp(heading.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"))).toBeInTheDocument();
  });
});

describe("interactive quality checks", () => {
  it("shows duplicate error when adding a student with an existing University ID", () => {
    renderPage(Students, "/students");
    fireEvent.click(screen.getByRole("button", { name: /Add Student/i }));
    const dialog = document.querySelector('[role="dialog"]');
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
    const values = {
      nameAr: "أحمد تجريبي", nameEn: "Ahmed Test", nationalId: "33333333333333",
      universityId: "20221045", email: "dup@uni.edu.sa", mobile: "01123456789",
      department: "Computer Science", gpa: "3.4", season: "Summer 2026",
    };
    Object.entries(values).forEach(([key, value]) => {
      const labels = [...dialog.querySelectorAll("label")];
      const target = labels.find((label) => label.textContent.includes(
        key === "nameAr" ? "Full Name (Arabic)" : key === "nameEn" ? "Full Name (English)" :
        key === "nationalId" ? "National ID" : key === "universityId" ? "University ID" :
        key === "email" ? "Academic email" : key === "mobile" ? "Mobile" :
        key === "department" ? "Department" : key === "gpa" ? "GPA" : "Season",
      ))?.querySelector("input");
      if (target) {
        setter.call(target, value);
        fireEvent.input(target, { target: { value } });
      }
    });
    fireEvent.click([...dialog.querySelectorAll("button")].find((b) => b.textContent.trim() === "Save"));
    expect(dialog.textContent).toMatch(/already registered/i);
  });

  it("opens the submit task modal from My Tasks", () => {
    renderPage(MyTasks, "/my-tasks");
    fireEvent.click(screen.getByRole("button", { name: /Submit Task/i }));
    expect(document.querySelector('[role="dialog"]').textContent).toMatch(/Submit Task Deliverable/i);
  });

  it("shows not-found for an invalid certificate number", () => {
    renderPage(VerifyCertificate, "/verify");
    const input = document.querySelector("input");
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
    setter.call(input, "WRONG-NUMBER");
    fireEvent.input(input, { target: { value: "WRONG-NUMBER" } });
    fireEvent.click(screen.getByRole("button", { name: /^Verify$/i }));
    expect(screen.getByText(/Certificate not found/i)).toBeInTheDocument();
  });
});
