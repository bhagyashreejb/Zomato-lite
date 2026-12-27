-- Demo data so the page has realistic content on first load.
-- Idempotent: safe to re-run. These are illustrative sample reviews, not verified diner visits.

INSERT INTO restaurants (id, name, area) VALUES
  (1, 'Tandoor & Co.', 'Indiranagar, Bengaluru'),
  (2, 'Saffron Bowl', 'Koramangala, Bengaluru'),
  (3, 'The Filter House', 'HSR Layout, Bengaluru')
ON CONFLICT (id) DO NOTHING;

INSERT INTO reviews (id, restaurant_id, display_name, stars, text, status, device_key, created_at) VALUES
  (1, 1, 'Priya S.', 5, 'The butter chicken and garlic naan were excellent. Staff were warm and the food arrived quickly even on a Friday night.', 'visible', 'seed-01', now() - interval '3 days'),
  (2, 1, 'Arjun M.', 5, 'Generous portions and genuine flavour. Easily one of the best value meals I have had in Indiranagar this month.', 'visible', 'seed-02', now() - interval '5 days'),
  (3, 1, 'Neha K.', 4, 'Lovely ambience and attentive servers, but we waited about 20 minutes for a table and the menu felt a little overpriced.', 'visible', 'seed-03', now() - interval '6 days'),
  (4, 1, 'Rohan D.', 3, 'Food was decent though a bit overpriced for what you get. Service was slow and the dining room was quite noisy.', 'visible', 'seed-04', now() - interval '9 days'),
  (5, 1, 'Meera V.', 5, 'Fresh ingredients and spotless open kitchen. The dal makhani tasted slow-cooked and the naan came out piping hot.', 'visible', 'seed-05', now() - interval '11 days'),
  (6, 1, 'Kabir T.', 4, 'Quick service and friendly team. Portions could be a touch bigger for the price, but I would happily go back.', 'visible', 'seed-06', now() - interval '14 days'),
  (7, 1, 'Ananya R.', 2, 'We were kept waiting and the curry arrived lukewarm. Not the experience the ratings led me to expect.', 'visible', 'seed-07', now() - interval '17 days'),
  (8, 1, 'Siddharth P.', 5, 'Consistently great food every time I visit. Clean tables, quick refills, and the staff always make you feel welcome.', 'visible', 'seed-08', now() - interval '21 days'),
  (9, 1, 'Divya N.', 4, 'Good value thali and a calm corner to sit. Gets crowded and noisy around 8 pm, so go a little earlier.', 'visible', 'seed-09', now() - interval '25 days'),
  (10, 2, 'Isha G.', 4, 'Healthy bowls with bold flavours. Quick service and plenty of vegetarian options, though seating is limited.', 'visible', 'seed-10', now() - interval '2 days'),
  (11, 2, 'Vikram L.', 4, 'Fresh ingredients and good value for a weekday lunch. Staff were helpful with customising the spice level.', 'visible', 'seed-11', now() - interval '4 days'),
  (12, 2, 'Tanvi B.', 3, 'Nice food but the place gets crowded and noisy at lunch. A little overpriced for a quick bowl.', 'visible', 'seed-12', now() - interval '8 days'),
  (13, 2, 'Nikhil A.', 5, 'Clean, calm and consistently tasty. The quinoa bowl was fresh and filling, and the order came out in minutes.', 'visible', 'seed-13', now() - interval '12 days'),
  (14, 3, 'Sneha J.', 5, 'Best filter coffee in the neighbourhood. Cozy ambience, friendly staff and genuinely great value.', 'visible', 'seed-14', now() - interval '1 day'),
  (15, 3, 'Aditya C.', 4, 'Strong coffee and a clean little space. Gets a bit crowded on Sunday mornings but worth the stop.', 'visible', 'seed-15', now() - interval '7 days')
ON CONFLICT (id) DO NOTHING;

INSERT INTO review_tags (review_id, tag, sentiment) VALUES
  (1, 'Great food', 'like'), (1, 'Fast service', 'like'), (1, 'Friendly staff', 'like'),
  (2, 'Great food', 'like'), (2, 'Good value', 'like'), (2, 'Good portions', 'like'),
  (3, 'Cozy ambience', 'like'), (3, 'Friendly staff', 'like'), (3, 'Waiting time', 'dislike'), (3, 'Overpriced', 'dislike'),
  (4, 'Overpriced', 'dislike'), (4, 'Slow service', 'dislike'), (4, 'Noisy', 'dislike'),
  (5, 'Fresh ingredients', 'like'), (5, 'Clean place', 'like'), (5, 'Great food', 'like'),
  (6, 'Fast service', 'like'), (6, 'Friendly staff', 'like'), (6, 'Small portions', 'dislike'),
  (7, 'Slow service', 'dislike'), (7, 'Cold food', 'dislike'), (7, 'Waiting time', 'dislike'),
  (8, 'Great food', 'like'), (8, 'Clean place', 'like'), (8, 'Fast service', 'like'), (8, 'Friendly staff', 'like'),
  (9, 'Good value', 'like'), (9, 'Cozy ambience', 'like'), (9, 'Crowded', 'dislike'), (9, 'Noisy', 'dislike'),
  (10, 'Great food', 'like'), (10, 'Fast service', 'like'), (10, 'Crowded', 'dislike'),
  (11, 'Fresh ingredients', 'like'), (11, 'Good value', 'like'), (11, 'Friendly staff', 'like'),
  (12, 'Crowded', 'dislike'), (12, 'Noisy', 'dislike'), (12, 'Overpriced', 'dislike'),
  (13, 'Clean place', 'like'), (13, 'Fresh ingredients', 'like'), (13, 'Fast service', 'like'), (13, 'Good portions', 'like'),
  (14, 'Great food', 'like'), (14, 'Cozy ambience', 'like'), (14, 'Friendly staff', 'like'), (14, 'Good value', 'like'),
  (15, 'Clean place', 'like'), (15, 'Crowded', 'dislike')
ON CONFLICT DO NOTHING;

-- Keep identity sequences ahead of the explicitly seeded ids.
SELECT setval(pg_get_serial_sequence('restaurants', 'id'), GREATEST(3, (SELECT max(id) FROM restaurants)));
SELECT setval(pg_get_serial_sequence('reviews', 'id'), GREATEST(15, (SELECT max(id) FROM reviews)));
SELECT setval(pg_get_serial_sequence('reports', 'id'), GREATEST(1, (SELECT coalesce(max(id), 1) FROM reports)));
