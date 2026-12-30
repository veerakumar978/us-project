-- Provisional lists (Q-02 roles). Roles map to permissions in src/identity/access/roles.ts.
insert into identity.role (code, name, self_service) values
  ('PROFESSIONAL', 'Professional', false),
  ('FREELANCER', 'Freelancer', true),
  ('CLIENT', 'Client', true),
  ('LEARNER', 'Learner', true),
  ('RECRUITER', 'Recruiter', false),
  ('ADMINISTRATOR', 'Administrator', false);

insert into identity.skill (name) values
  ('Accounting'), ('Bookkeeping'), ('Brand design'), ('Business analysis'), ('Cloud computing'),
  ('Content writing'), ('Copywriting'), ('Customer service'), ('Cybersecurity'), ('Data analysis'),
  ('Data visualization'), ('Database design'), ('Digital marketing'), ('Email marketing'),
  ('Event planning'), ('Excel'), ('Financial planning'), ('Graphic design'), ('HTML and CSS'),
  ('Human resources'), ('Illustration'), ('Interviewing'), ('Java'), ('JavaScript'),
  ('Leadership'), ('Machine learning'), ('Market research'), ('Mobile development'),
  ('Negotiation'), ('Node.js'), ('Operations'), ('Photography'), ('Product management'),
  ('Project management'), ('Prototyping'), ('Public speaking'), ('Python'), ('React'),
  ('Recruiting'), ('Sales'), ('Search engine optimization'), ('Social media'),
  ('Software testing'), ('SQL'), ('Teaching'), ('Translation'), ('TypeScript'), ('UX design'),
  ('UX research'), ('Video editing');

insert into identity.interest (name) values
  ('Arts and culture'), ('Career change'), ('Community projects'), ('Design'), ('Education'),
  ('Entrepreneurship'), ('Environment'), ('Finance'), ('Freelancing'), ('Health and wellness'),
  ('Leadership'), ('Marketing'), ('Mentoring'), ('Networking'), ('Nonprofits'), ('Remote work'),
  ('Science'), ('Small business'), ('Startups'), ('Technology');
