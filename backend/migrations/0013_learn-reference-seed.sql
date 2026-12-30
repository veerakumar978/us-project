-- Non-user reference categories & subcategories for U LEARN Academy.
insert into learn.course_category (slug, name, description, sort_order) values
  ('technology', 'Technology & Software', 'Programming, web development, databases, cloud and cybersecurity.', 1),
  ('data-science', 'Data & Analytics', 'SQL, spreadsheets, visualization and statistical analysis (non-AI fundamentals).', 2),
  ('design', 'Design & Creative', 'UI/UX, design systems, accessibility and prototyping.', 3),
  ('business', 'Business & Management', 'Operations, project management, finance and leadership.', 4),
  ('communication', 'Communication & Languages', 'Technical writing, public speaking, English, Telugu and Hindi fluency.', 5),
  ('academics', 'Academic Foundations', 'Core mathematics, computer science theory and engineering fundamentals.', 6)
on conflict (slug) do nothing;

insert into learn.course_category (parent_id, slug, name, description, sort_order)
select c.id, v.slug, v.name, v.descr, v.ord
from (values
  ('technology', 'web-development', 'Web Development', 'HTML, CSS, JavaScript, React and REST APIs.', 1),
  ('technology', 'backend-databases', 'Backend & Databases', 'Node.js, PostgreSQL, schema modeling and API security.', 2),
  ('technology', 'testing-quality', 'Testing & Quality', 'Automated unit, integration and accessibility testing.', 3),
  ('data-science', 'sql-reporting', 'SQL & Reporting', 'Relational queries, joins, indexing and dashboards.', 1),
  ('design', 'accessibility-ux', 'Accessibility & UX', 'WCAG usability, keyboard navigation and research.', 1),
  ('communication', 'technical-writing', 'Technical Writing', 'Documentation, specs and clear engineering communication.', 1)
) as v(parent_slug, slug, name, descr, ord)
join learn.course_category c on c.slug = v.parent_slug
on conflict (slug) do nothing;
