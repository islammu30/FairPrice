// Infrastructure: where mentors come from. Edit the sample profiles here, or replace all() with an API call.
// track: "Frontend", "Backend", "Mobile" or "Data". photo: image path, or "" to show initials.
FP.MentorDirectory = class {
  all() {
    return [
    { name: 'Omar Hassan', role: 'Frontend Developer', track: 'Frontend', years: 6, location: 'Cairo', languages: 'Arabic, English', availability: 'Sun & Tue evenings', email: 'omar@example.com', photo: '',
      bio: 'Builds responsive, accessible websites and helps freelancers ship clean front-end work.',
      skills: ['HTML', 'CSS', 'JavaScript'],
      topics: ['Scoping a landing page', 'Code review', 'Building a portfolio'] },
    { name: 'Mariam Adel', role: 'Backend Developer', track: 'Backend', years: 8, location: 'Alexandria', languages: 'Arabic, English', availability: 'Mon & Wed evenings', email: 'mariam@example.com', photo: '',
      bio: 'Designs APIs and databases, and teaches how to estimate the hidden work behind them.',
      skills: ['Node.js', 'SQL', 'REST APIs'],
      topics: ['Estimating backend work', 'Database design', 'Handling scope changes'] },
    { name: 'Youssef Nabil', role: 'Mobile App Developer', track: 'Mobile', years: 5, location: 'Giza', languages: 'Arabic, English', availability: 'Saturday mornings', email: 'youssef@example.com', photo: '',
      bio: 'Makes Android and iOS apps and guides freelancers from first brief to store release.',
      skills: ['Flutter', 'Android', 'Firebase'],
      topics: ['Pricing an app project', 'Planning milestones', 'Publishing to app stores'] },
    { name: 'Salma Fathy', role: 'Full-Stack Developer', track: 'Backend', years: 7, location: 'Mansoura', languages: 'Arabic, English, French', availability: 'Thursday afternoons', email: 'salma@example.com', photo: '',
      bio: 'Delivers complete web products and coaches freelancers on client communication.',
      skills: ['React', 'Django', 'PostgreSQL'],
      topics: ['Writing proposals', 'Talking to clients', 'Setting revision limits'] },
    { name: 'Karim Mostafa', role: 'Data Developer', track: 'Data', years: 4, location: 'Cairo', languages: 'Arabic, English', availability: 'Friday evenings', email: 'karim@example.com', photo: '',
      bio: 'Turns raw data into dashboards and helps freelancers package data work as a service.',
      skills: ['Python', 'SQL', 'Power BI'],
      topics: ['Packaging data services', 'Choosing a pricing model', 'Automating reports'] },
    { name: 'Nour El-Din Samir', role: 'UI Developer', track: 'Frontend', years: 3, location: 'Tanta', languages: 'Arabic, English', availability: 'Sunday afternoons', email: 'nour@example.com', photo: '',
      bio: 'Turns designs into polished interfaces and mentors freelancers who are just starting.',
      skills: ['CSS', 'Figma', 'Bootstrap'],
      topics: ['Getting a first client', 'Design handoff', 'Pricing small jobs'] }
  ].map((m) => new FP.MentorProfile(m));
  }
};
