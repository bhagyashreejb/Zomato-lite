-- Ten well-known Bengaluru restaurants with illustrative demo reviews and food options.
-- Idempotent: safe to re-run. Reviews posted by real testers (id >= 20 on restaurant 1) are preserved.

-- Remove the original three placeholder demo reviews for restaurants 2 and 3.
DELETE FROM reviews WHERE restaurant_id IN (2, 3) AND id < 100;

INSERT INTO restaurants (id, name, area) VALUES
  (1, 'Nagarjuna', 'Residency Road, Ashok Nagar'),
  (2, 'Vidyarthi Bhavan', 'Gandhi Bazaar, Basavanagudi'),
  (3, 'MTR (Mavalli Tiffin Rooms)', 'Lalbagh Fort Road, Mavalli'),
  (4, 'Toit', '100 Feet Road, Indiranagar'),
  (5, 'Truffles', 'St. Marks Road, Ashok Nagar'),
  (6, 'The Rameshwaram Cafe', '100 Feet Road, Indiranagar'),
  (7, 'Brahmins'' Coffee Bar', 'Temple Street, Malleshwaram'),
  (8, 'Third Wave Coffee', '12th Main, Indiranagar'),
  (9, 'Shivaji Military Hotel', '9th Main, Jayanagar'),
  (10, 'Karavalli', 'Residency Road, Bengaluru')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, area = EXCLUDED.area;

INSERT INTO reviews (id, restaurant_id, display_name, stars, text, status, device_key, created_at) VALUES
  (100, 2, 'Priya S.', 5, 'The masala dosa is crisp and the ghee roast melts in your mouth. Worth the queue every single time.', 'visible', 'seed-100', now() - interval '2 days'),
  (101, 2, 'Arjun M.', 5, 'An institution for a reason. Filter coffee and khara bath make the perfect quick breakfast here.', 'visible', 'seed-101', now() - interval '6 days'),
  (102, 2, 'Neha K.', 4, 'Authentic old-school flavours and friendly staff, but expect to share a table during peak hours.', 'visible', 'seed-102', now() - interval '11 days'),
  (103, 2, 'Rohan D.', 4, 'Loved the ghee podi dosa. Gets crowded and a bit noisy on Sunday mornings, yet the food is worth it.', 'visible', 'seed-103', now() - interval '16 days'),

  (104, 3, 'Meera V.', 5, 'The rava idli and badam halwa are legendary. Spotless dining room and consistently warm service.', 'visible', 'seed-104', now() - interval '3 days'),
  (105, 3, 'Kabir T.', 5, 'Traditional dosas done right, with great coffee to finish. Slightly pricey but the quality shows.', 'visible', 'seed-105', now() - interval '8 days'),
  (106, 3, 'Ananya R.', 4, 'Classic Bengaluru breakfast and quick service even with the crowd. Queue moves faster than it looks.', 'visible', 'seed-106', now() - interval '14 days'),

  (107, 4, 'Siddharth P.', 4, 'Great craft beer and a lively vibe. The Toit special pizza was excellent, though food took a while.', 'visible', 'seed-107', now() - interval '1 day'),
  (108, 4, 'Divya N.', 5, 'Best pub food in Indiranagar. Friendly staff, generous portions and the pork ribs were superb.', 'visible', 'seed-108', now() - interval '7 days'),
  (109, 4, 'Vikram L.', 3, 'Fun atmosphere but very crowded and noisy on Friday nights. Wings were good, prices felt steep.', 'visible', 'seed-109', now() - interval '13 days'),

  (110, 5, 'Isha G.', 5, 'The mushroom cheese burger and death by chocolate are unbeatable. Cozy spot for a quick treat.', 'visible', 'seed-110', now() - interval '2 days'),
  (111, 5, 'Tanvi B.', 4, 'Great shakes and comfort food with fast service. Gets busy after work, so go early.', 'visible', 'seed-111', now() - interval '9 days'),
  (112, 5, 'Nikhil A.', 4, 'Solid burgers and generous desserts. A little overpriced, but the portions make up for it.', 'visible', 'seed-112', now() - interval '18 days'),

  (113, 6, 'Sneha J.', 5, 'Ghee podi idli arrived piping hot in minutes. Fresh ingredients and friendly counter staff.', 'visible', 'seed-113', now() - interval '1 day'),
  (114, 6, 'Aditya C.', 4, 'Crisp dosas and strong filter coffee. It gets crowded and noisy, but service stayed quick.', 'visible', 'seed-114', now() - interval '5 days'),
  (115, 6, 'Rhea P.', 4, 'Clean place and good value for a fast breakfast. Waiting time was about 15 minutes on a Sunday.', 'visible', 'seed-115', now() - interval '12 days'),

  (116, 7, 'Karthik R.', 5, 'Nothing beats their filter coffee and khara bath. Friendly staff and genuine old Bengaluru charm.', 'visible', 'seed-116', now() - interval '4 days'),
  (117, 7, 'Lakshmi N.', 5, 'Simple, fresh and great value. The dosa and kesari bath remind me of home.', 'visible', 'seed-117', now() - interval '10 days'),
  (118, 7, 'Deepak S.', 4, 'Always packed in the morning and seating is tight, but the coffee is worth every minute.', 'visible', 'seed-118', now() - interval '19 days'),

  (119, 8, 'Ananya R.', 4, 'Smooth flat white and a calm corner to work. Good value for a specialty coffee place.', 'visible', 'seed-119', now() - interval '2 days'),
  (120, 8, 'Rohan D.', 5, 'Consistently great coffee and fresh pastries. Clean space and friendly baristas.', 'visible', 'seed-120', now() - interval '8 days'),
  (121, 8, 'Meera V.', 3, 'Nice ambience but a bit overpriced and slow during the morning rush.', 'visible', 'seed-121', now() - interval '15 days'),

  (122, 9, 'Arjun M.', 5, 'Authentic military-hotel flavours and huge portions. The chicken biryani and mutton sukka are stellar.', 'visible', 'seed-122', now() - interval '3 days'),
  (123, 9, 'Priya S.', 4, 'Bold spices and good value. Expect a wait and a lively, noisy dining room at lunch.', 'visible', 'seed-123', now() - interval '9 days'),
  (124, 9, 'Kabir T.', 5, 'Best biryani in Jayanagar. Friendly staff and food that arrives fast once you are seated.', 'visible', 'seed-124', now() - interval '17 days'),

  (125, 10, 'Isha G.', 5, 'Superb coastal food. The ghee roast and neer dosa were full of flavour, and the service was attentive.', 'visible', 'seed-125', now() - interval '4 days'),
  (126, 10, 'Vikram L.', 4, 'Beautiful ambience and memorable seafood. On the expensive side, but great for a special meal.', 'visible', 'seed-126', now() - interval '12 days'),
  (127, 10, 'Siddharth P.', 5, 'Ghee roast is a must-try. Clean place, warm staff and genuinely fresh ingredients.', 'visible', 'seed-127', now() - interval '20 days')
ON CONFLICT (id) DO NOTHING;

INSERT INTO review_tags (review_id, tag, sentiment) VALUES
  (100, 'Great food', 'like'), (100, 'Fast service', 'like'), (100, 'Waiting time', 'dislike'),
  (101, 'Great food', 'like'), (101, 'Good value', 'like'), (101, 'Friendly staff', 'like'),
  (102, 'Friendly staff', 'like'), (102, 'Crowded', 'dislike'),
  (103, 'Great food', 'like'), (103, 'Crowded', 'dislike'), (103, 'Noisy', 'dislike'),
  (104, 'Clean place', 'like'), (104, 'Great food', 'like'), (104, 'Friendly staff', 'like'),
  (105, 'Great food', 'like'), (105, 'Overpriced', 'dislike'),
  (106, 'Fast service', 'like'), (106, 'Great food', 'like'), (106, 'Waiting time', 'dislike'),
  (107, 'Great food', 'like'), (107, 'Slow service', 'dislike'), (107, 'Crowded', 'dislike'),
  (108, 'Great food', 'like'), (108, 'Good portions', 'like'), (108, 'Friendly staff', 'like'),
  (109, 'Crowded', 'dislike'), (109, 'Noisy', 'dislike'), (109, 'Overpriced', 'dislike'),
  (110, 'Great food', 'like'), (110, 'Fast service', 'like'), (110, 'Cozy ambience', 'like'),
  (111, 'Fast service', 'like'), (111, 'Crowded', 'dislike'),
  (112, 'Good portions', 'like'), (112, 'Overpriced', 'dislike'),
  (113, 'Fast service', 'like'), (113, 'Fresh ingredients', 'like'), (113, 'Friendly staff', 'like'),
  (114, 'Great food', 'like'), (114, 'Crowded', 'dislike'), (114, 'Noisy', 'dislike'),
  (115, 'Clean place', 'like'), (115, 'Good value', 'like'), (115, 'Waiting time', 'dislike'),
  (116, 'Great food', 'like'), (116, 'Friendly staff', 'like'), (116, 'Good value', 'like'),
  (117, 'Fresh ingredients', 'like'), (117, 'Good value', 'like'), (117, 'Great food', 'like'),
  (118, 'Crowded', 'dislike'), (118, 'Waiting time', 'dislike'),
  (119, 'Cozy ambience', 'like'), (119, 'Good value', 'like'),
  (120, 'Great food', 'like'), (120, 'Clean place', 'like'), (120, 'Friendly staff', 'like'),
  (121, 'Overpriced', 'dislike'), (121, 'Slow service', 'dislike'),
  (122, 'Great food', 'like'), (122, 'Good portions', 'like'), (122, 'Good value', 'like'),
  (123, 'Great food', 'like'), (123, 'Crowded', 'dislike'), (123, 'Noisy', 'dislike'),
  (124, 'Fast service', 'like'), (124, 'Great food', 'like'), (124, 'Waiting time', 'dislike'),
  (125, 'Great food', 'like'), (125, 'Friendly staff', 'like'), (125, 'Fresh ingredients', 'like'),
  (126, 'Cozy ambience', 'like'), (126, 'Overpriced', 'dislike'),
  (127, 'Great food', 'like'), (127, 'Clean place', 'like'), (127, 'Fresh ingredients', 'like')
ON CONFLICT DO NOTHING;

INSERT INTO restaurant_dishes (restaurant_id, name, description, price, is_veg, category) VALUES
  (1, 'Andhra Chicken Curry', 'Slow-cooked spicy gravy with tender chicken, served with steamed rice.', 390, false, 'Main Course'),
  (1, 'Guntur Paneer', 'Paneer tikka in a fiery Guntur chilli masala.', 320, true, 'Main Course'),
  (1, 'Hyderabadi Chicken Dum Biryani', 'Fragrant long-grain rice layered with marinated chicken and saffron.', 420, false, 'Biryani'),
  (1, 'Butter Naan', 'Tandoor-baked soft naan brushed with butter.', 65, true, 'Breads'),
  (1, 'Ghee Roast Dosa', 'Crisp dosa roasted with generous ghee and served with chutneys.', 180, true, 'South Indian'),

  (2, 'Masala Dosa', 'Golden crisp dosa filled with spiced potato masala.', 95, true, 'South Indian'),
  (2, 'Ghee Roast Dosa', 'Extra-crisp dosa finished with pure ghee.', 120, true, 'South Indian'),
  (2, 'Idli Vada', 'Two soft idlis paired with a crisp medu vada and sambar.', 75, true, 'Breakfast'),
  (2, 'Filter Coffee', 'Strong South Indian decoction with frothy milk.', 40, true, 'Beverages'),

  (3, 'Traditional Masala Dosa', 'The classic MTR dosa with potato palya and three chutneys.', 130, true, 'South Indian'),
  (3, 'Rava Idli', 'Steamed semolina idli with cashews and curry leaves.', 95, true, 'Breakfast'),
  (3, 'Badam Halwa', 'Rich almond halwa finished with ghee.', 160, true, 'Desserts'),
  (3, 'Filter Coffee', 'Signature MTR filter coffee served in a davara tumbler.', 55, true, 'Beverages'),

  (4, 'Toit Special Pizza', 'Thin-crust pizza with roasted peppers, cheese and house seasoning.', 520, true, 'Mains'),
  (4, 'Pork Ribs', 'Smoky slow-roasted ribs with a tangy house glaze.', 680, false, 'Mains'),
  (4, 'Peri Peri Chicken Wings', 'Crispy wings tossed in peri peri spice.', 440, false, 'Starters'),
  (4, 'Craft Beer', 'Rotating house-brewed draft pint.', 350, true, 'Beverages'),

  (5, 'Mushroom Cheese Burger', 'Juicy mushroom patty with melted cheese and truffle mayo.', 340, true, 'Burgers'),
  (5, 'Chicken Steak Burger', 'Grilled chicken breast with lettuce and house sauce.', 380, false, 'Burgers'),
  (5, 'Death by Chocolate', 'Layered chocolate brownie cake with hot fudge.', 280, true, 'Desserts'),
  (5, 'Dirty Chocolate Shake', 'Thick chocolate shake with cookie crumble.', 260, true, 'Beverages'),

  (6, 'Ghee Podi Idli', 'Soft idlis tossed in spicy gunpowder and ghee.', 120, true, 'Breakfast'),
  (6, 'Rameshwaram Masala Dosa', 'Crisp dosa with potato masala and signature chutneys.', 150, true, 'South Indian'),
  (6, 'Mini Ghee Roast', 'Bite-sized crisp ghee roast dosas.', 110, true, 'South Indian'),
  (6, 'Filter Coffee', 'Freshly brewed South Indian filter coffee.', 50, true, 'Beverages'),

  (7, 'Filter Coffee', 'Strong, aromatic coffee served piping hot.', 35, true, 'Beverages'),
  (7, 'Khara Bath', 'Spicy semolina breakfast cake with chutney.', 45, true, 'Breakfast'),
  (7, 'Masala Dosa', 'Simple, crisp dosa with potato filling.', 80, true, 'South Indian'),
  (7, 'Kesari Bath', 'Sweet saffron semolina with cashews.', 50, true, 'Desserts'),

  (8, 'Flat White', 'Double espresso with silky microfoam.', 220, true, 'Coffee'),
  (8, 'Cold Brew', 'Slow-steeped cold coffee over ice.', 240, true, 'Coffee'),
  (8, 'Avocado Toast', 'Sourdough toast with smashed avocado and poached egg.', 320, true, 'Breakfast'),
  (8, 'Almond Croissant', 'Flaky pastry filled with almond cream.', 260, true, 'Bakery'),

  (9, 'Chicken Biryani', 'Spicy military-hotel style biryani with raita.', 260, false, 'Biryani'),
  (9, 'Mutton Sukka', 'Dry-roasted mutton pieces with freshly ground spices.', 340, false, 'Main Course'),
  (9, 'Ragi Mudde & Curry', 'Traditional ragi balls served with spicy chicken curry.', 180, false, 'Main Course'),
  (9, 'Koozhi Curry', 'Slow-cooked country chicken curry with ragi mudde.', 280, false, 'Main Course'),

  (10, 'Mangalorean Ghee Roast', 'Fiery roasted chicken or prawns in ghee and Byadgi chilli masala.', 620, false, 'Coastal Specials'),
  (10, 'Konkani Fish Curry', 'Tangy coconut-based curry with fresh catch of the day.', 680, false, 'Coastal Specials'),
  (10, 'Prawn Balchao', 'Spicy pickled prawns with a hint of vinegar.', 720, false, 'Coastal Specials'),
  (10, 'Neer Dosa', 'Delicate rice lace dosa served with coconut chutney.', 240, true, 'South Indian')
ON CONFLICT (restaurant_id, name) DO NOTHING;

SELECT setval(pg_get_serial_sequence('restaurants', 'id'), GREATEST(10, (SELECT max(id) FROM restaurants)));
SELECT setval(pg_get_serial_sequence('reviews', 'id'), GREATEST(127, (SELECT max(id) FROM reviews)));
SELECT setval(pg_get_serial_sequence('reports', 'id'), GREATEST(1, (SELECT coalesce(max(id), 1) FROM reports)));
SELECT setval(pg_get_serial_sequence('restaurant_dishes', 'id'), GREATEST(1, (SELECT coalesce(max(id), 1) FROM restaurant_dishes)));
