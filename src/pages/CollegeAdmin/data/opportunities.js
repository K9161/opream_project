// API: استبدل هذه البيانات التجريبية بـ GET الفرص بانتظار الاعتماد، مع أعداد كل حالة من الخادم.
export const OPPORTUNITY_COUNTS = { pending: 0, approved: 28, returned: 3, rejected: 2 };
export const OPPORTUNITY_KPIS = { accreditation: "91.4%", verified: "148 / 180", overdue: 4 };

export const OPPORTUNITIES = [
  {
    id: 1, ref: "OPP-2024-RYD-0419", company: "Apex Cloud Solutions", tier: "Tier 1 Strategic Partner", icon: "cloud", cr: "1010892411", site: "Riyadh Tech Valley Zone A",
    fit: 86, fitNote: "3 Discrepancies Flagged", title: "Cloud Systems & Site Reliability Engineering Internship", departments: ["Computer Science", "Software Engineering"],
    ects: "6.0", weeks: 16, hours: 480, tracks: [["DevOps & CI/CD Pipeline", 4], ["Cloud Architecture & Terraform", 3], ["Infrastructure Security", 2]],
    submitted: "Oct 24, 2024", by: "Reem Al-Ghamdi (Host HR Lead)", mentor: "Tariq Mansour, Principal SRE (MSc CS)",
    deviations: ["Track 2 (Terraform) lacks assigned industry supervisor credentials.", "Weekly hands-on coding allocation falls below 24 hrs/wk threshold."],
    draftNotes: "1. Provide official CV and engineering charter registration for Track 2 supervisor.\n2. Adjust syllabus module 3 to ensure full-stack deployment tasks are assessed by week 8.",
  },
  {
    id: 2, ref: "OPP-2024-DHA-0422", company: "Aramco Digital", tier: "National Energy Consortium", icon: "bot", cr: "2050000182", site: "Dhahran Global R&D Hub",
    fit: 98, fitNote: "Complies with KSU CS-499", title: "AI & Machine Learning Applied Research Cohort", departments: ["Computer Science", "Artificial Intelligence"],
    ects: "8.0", weeks: 20, hours: 600, tracks: [["Large Language Models & Agentic RAG", 5], ["Computer Vision for Edge Automation", 4], ["Industrial Time-series Analytics", 3]],
    submitted: "Oct 25, 2024", by: "Faisal Al-Subaie (Talent Director)", mentor: "Dr. Noura Al-Otaibi, Head of AI Research", deviations: [], draftNotes: "",
  },
  {
    id: 3, ref: "OPP-2024-RYD-0427", company: "Elm Security", tier: "Government Tech Partner", icon: "shield", cr: "1010183294", site: "Digital Security Center Al-Nakheel",
    fit: 92, fitNote: "NCA Accreditation Ready", title: "Cybersecurity SOC Analyst & Threat Intelligence Training", departments: ["Information Technology", "Cybersecurity"],
    ects: "6.0", weeks: 16, hours: 480, tracks: [["L1/L2 Incident Triage & SIEM", 3], ["Malware Sandbox Analysis", 3]],
    submitted: "Oct 26, 2024", by: "Majed Al-Humaidi (Security Operations)", mentor: "Eng. Khalid Al-Zahrani (CISSP, CISM)", deviations: [], draftNotes: "",
  },
  {
    id: 4, ref: "OPP-2024-JED-0430", company: "Bupa Arabia Digital", tier: "InsurTech Specialized", icon: "health", cr: "4030194883", site: "Digital Experience Lab Jeddah",
    fit: 79, fitNote: "Requires Mobile Dev Mentor", title: "Enterprise Mobile Health & Distributed Microservices", departments: ["Software Engineering", "Information Systems"],
    ects: "6.0", weeks: 16, hours: 480, tracks: [["Flutter / Swift Health Integrations", 4], ["Event-Driven Microservices (Go/Kafka)", 4]],
    submitted: "Oct 27, 2024", by: "Dania Bakhashwain (Host Coordinator)", mentor: "Omar Qadi, Staff Architect",
    deviations: ["No mobile development mentor is assigned."], draftNotes: "",
  },
];

export const RETURN_CAUSES = ["Academic Syllabus Misalignment", "Missing Supervisor Credentials", "Insufficient Training Hours", "Incomplete Documentation"];
export const GUIDELINE_FILE = { name: "KSU_CCIS_Internship_Standard_2024_v2.pdf", size: "1.4 MB" };
