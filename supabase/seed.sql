insert into public.categories (name, slug, icon, sort_order) values
  ('Tecnologia', 'tecnologia', 'laptop', 1),
  ('Casa e Cozinha', 'casa-cozinha', 'cooking-pot', 2),
  ('Desporto', 'desporto', 'dumbbell', 3),
  ('Beleza', 'beleza', 'sparkles', 4),
  ('Livros', 'livros', 'book-open', 5),
  ('Brinquedos', 'brinquedos', 'gamepad-2', 6)
on conflict (slug) do nothing;
