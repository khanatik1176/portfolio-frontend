import { BASE, readContent, type BuiltInTemplate, type CvContent } from "./cv";

/** The owner's own CV (public/cv/khanatikfaisal-cv.pdf) as a template: same look, same wording. */

const bullets = (...points: string[]) => points.map((p) => `- ${p}`).join("\n");

const SECTIONS = [
  {
    kind: "experience",
    title: "Work Experience",
    items: [
      {
        title: "Software Engineer",
        subtitle: "ACI PLC",
        location: "ACI Centre 245, Tejgaon Industrial Area, Dhaka",
        start: "October 2025",
        end: "Present",
        text: bullets(
          "Develop and maintain enterprise-grade in-house and production software solutions supporting ACI's digital transformation initiatives.",
          "Design and implement scalable frontend and backend features using modern web technologies, ensuring high performance and maintainable architecture.",
          "Developed the complete frontend of Sereno Levande, ACI's property management platform, delivering responsive and intuitive user experiences.",
          "Designed and developed both the frontend and backend of an IoT-based fleet and vehicle monitoring platform, integrating real-time data visualization and device communication.",
          "Build and integrate RESTful APIs to improve system interoperability, data consistency, and business process automation.",
          "Refactor existing frontend and backend architectures to enhance scalability, performance, code quality, and long-term maintainability.",
          "Implement interactive geospatial features using React Leaflet for real-time location tracking and map-based visualization.",
          "Collaborate closely with business stakeholders, UI/UX designers, QA engineers, and cross-functional development teams to deliver reliable, production-ready software.",
          "Participate in requirement analysis, sprint planning, code reviews, testing, deployment, and production releases to ensure high-quality software delivery.",
          "Contribute to the continuous improvement of development practices by identifying optimization opportunities and implementing scalable technical solutions.",
          "Implemented SEO best practices, integrated Google Analytics and Meta Pixel, and configured Content Security Policy (CSP) to improve search visibility, user analytics, marketing insights, and application security for the Sereno Levande platform.",
        ),
      },
      {
        title: "Frontend Developer",
        subtitle: "Deep Mind Labs",
        location: "Uttara, Dhaka",
        start: "March 2025",
        end: "September 2025",
        text: bullets(
          "Collaborated closely with UI/UX designers, AI, and backend engineers to ensure seamless integration of frontend features in an agile Scrum environment.",
          "Developed responsive, user-friendly interfaces for in-house healthcare products and multiple client projects.",
          "Built and integrated chatbot systems powered by LLM to enhance user interaction and automate workflows.",
          "Contributed to designing and developing interfaces that effectively visualize AI-generated insights and healthcare data.",
          "Performed manual annotation of medical and general objects using HTML5 Canvas to support AI training and data labeling.",
          "Participated in sprint planning, daily stand-ups, and retrospectives to align development efforts with team goals and client requirements.",
        ),
      },
      {
        title: "Frontend Developer (Intern)",
        subtitle: "6sense Technologies",
        location: "Banasree, Dhaka, Bangladesh",
        start: "November 2024",
        end: "March 2025",
        text: bullets(
          "Collaborated with cross-functional teams, including Development, UI/UX, Testing, and Project Management, to ensure seamless project execution.",
          "Developed and integrated three internal projects, ensuring optimal performance and scalability.",
          "Successfully implemented new features and enhancements, improving project functionality and user experience.",
          "Conducted thorough unit tests and integration tests, guaranteeing code quality and reliability.",
          "Actively participated in Agile Scrum ceremonies, including daily standups, sprint planning, and retrospectives, to maintain team alignment and project momentum.",
          "Contributed to the refinement and execution of project goals through effective communication and teamwork.",
        ),
      },
      {
        title: "Frontend Developer (Contractual) | Remote",
        subtitle: "Deepchain Labs",
        location: "Uttara, Dhaka, Bangladesh",
        start: "August 2024",
        end: "October 2024",
        text: bullets(
          "Developed frontend web interface for a finance-focused website and web application.",
          "Developed interactive custom charts to visualize financial statistics.",
          "Assisted backend developer in the frontend integration phase.",
          "Performed unit testing & smoke testing of the entire website by following proper test case documentation.",
          "Followed agile methodologies throughout the development and testing phase.",
        ),
      },
    ],
  },
  {
    kind: "skills",
    title: "Skills",
    items: [
      {
        title: "Development",
        text: "React JS, Next JS, Django, Nest JS, ASP .NET, JavaScript, TypeScript, C#, Python, Redux, Context API, Tanstack Query, Tailwind CSS, HTML, CSS, Axios, Shadcn, Framer Motion, Oracle, MySQL, MSSQL, PostgreSQL, Auth JS",
      },
      {
        title: "Tools",
        text: "Trello, GitHub, Postman, Hoppscotch, Swagger, Docker, VS Code, Slack, Jest, Playwright, Jira, Refine",
      },
      {
        title: "Professional Attributes",
        text: "Adaptive Learner, Team Player, Analytical Thinker, Quick Learner, Time Management, Leadership, Project Management",
      },
      { title: "Interests", text: "DevOps, Full-Stack Development, Data Science, IoT" },
    ],
  },
  {
    kind: "projects",
    title: "Projects",
    items: [
      {
        title: "Digicraft Hospital Management System",
        text: bullets(
          "Role-based features for Doctor, Staff, Patient, and Super Admin (System Owner).",
          "Multi-tenancy implementation for SaaS Based software deployment.",
          "Integrated Medical AI Chatbot for streamlining the user experience.",
        ),
      },
      {
        title: "All in One Parcel Management System",
        text: bullets(
          "Role-based features for Management and Staff to fulfill parcel company needs.",
          "Parcel tracking and Fare estimation system.",
          "Dynamic searching and Ban system",
        ),
      },
    ],
  },
  {
    kind: "education",
    title: "Education",
    items: [
      {
        title: "Bachelors of Science in CSE",
        subtitle: "American International University-Bangladesh (AIUB)",
        start: "February 2021",
        end: "December 2024",
        text: "Major: Software Engineering • CGPA: 3.95",
      },
      {
        title: "HSC",
        subtitle: "Milestone College",
        start: "July 2017",
        end: "December 2020",
        text: "Major: Science • GPA: 5.00",
      },
    ],
  },
  {
    kind: "awards",
    title: "Awards",
    items: [
      {
        title: "Dean's List Honors",
        subtitle: "American International University - Bangladesh (AIUB)",
        text: "4x Award Winner",
      },
    ],
  },
  {
    kind: "custom",
    title: "References",
    items: [
      {
        title: "S. M. Shaon",
        subtitle: "Senior Software Engineer",
        text: "01329680076\nEmail: shaon@aci-bd.com",
      },
      {
        title: "Talha Jubaer",
        subtitle: "Software Engineer II, 6sense Technologies",
        text: "Email: talha@6sensehq.com",
      },
    ],
  },
];

const CONTENT = readContent({
  name: "KHAN ATIK FAISAL",
  title: "Software Engineer",
  email: "khanatik1176@gmail.com",
  phone: "01767159064",
  location: "Uttara, Dhaka",
  links: "https://github.com/khanatik1176\nhttps://www.linkedin.com/in/khanatikfaisal",
  summary:
    "Motivated Software Engineer with experience in designing and developing scalable web applications and enterprise software using Next.js, Django, NestJS, and modern JavaScript technologies. Experienced in building both frontend and backend solutions for production and in-house business applications, including IoT platforms, property management systems, and enterprise digital products. Passionate about writing clean, maintainable code, optimizing application performance, and delivering intuitive user experiences. Thrive in agile environments, collaborating with cross-functional teams to transform business requirements into reliable, high-quality software while continuously learning and embracing new technologies.",
  photo: "/images/profile.jpg",
  photoCrop: { zoom: 1, x: 50, y: 50 },
  // Fixed ids: random ones aren't allowed while Next.js prerenders the page.
  sections: SECTIONS.map((s, i) => ({
    ...s,
    id: `my-${i}`,
    items: s.items.map((item, j) => ({ ...item, id: `my-${i}-${j}` })),
  })),
});

export const MY_CV: BuiltInTemplate & { content: CvContent } = {
  id: "my-cv",
  name: "My CV",
  description: "The CV on your site: same look, same wording.",
  content: CONTENT,
  design: {
    ...BASE,
    font: "IBM Plex Serif",
    lineHeight: 1.4,
    margin: 10,
    spacing: 1.2,
    color: "#000000",
    heading: "above",
    dates: "right",
    lead: "company",
    stripe: true,
    stripeColor: "#0891b2",
    photo: "right",
    photoShape: "square",
    photoSize: 35,
    order: ["summary", "experience", "skills", "projects", "education", "awards", "custom", "publications", "certifications", "languages"],
  },
};
