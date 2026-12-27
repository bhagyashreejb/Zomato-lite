-- Sample data for 5 Bengaluru restaurants, each with its own menu items and reviews.
-- Idempotent: safe to re-run. Reviews posted by testers are preserved on these restaurants.

DELETE FROM restaurants WHERE id NOT IN (1, 2, 4, 5, 10);

INSERT INTO restaurants (id, name, area, cuisine, delivery_minutes, image_url) VALUES
  (1, 'Nagarjuna', 'Residency Road, Ashok Nagar', 'Andhra, North Indian', 30, 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=900&q=75'),
  (2, 'Vidyarthi Bhavan', 'Gandhi Bazaar, Basavanagudi', 'South Indian, Dosa', 20, 'https://images.unsplash.com/photo-1630383249896-424e482df921?w=900&q=75'),
  (4, 'Toit', '100 Feet Road, Indiranagar', 'Pizza, Continental, Brewpub', 35, 'https://images.pexels.com/photos/941861/pexels-photo-941861.jpeg?auto=compress&cs=tinysrgb&w=900'),
  (5, 'Truffles', 'St. Marks Road, Ashok Nagar', 'Burgers, American, Desserts', 25, 'https://images.pexels.com/photos/1639557/pexels-photo-1639557.jpeg?auto=compress&cs=tinysrgb&w=900'),
  (10, 'Karavalli', 'Residency Road, Bengaluru', 'Coastal, Seafood', 40, 'https://images.pexels.com/photos/262978/pexels-photo-262978.jpeg?auto=compress&cs=tinysrgb&w=900')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  area = EXCLUDED.area,
  cuisine = EXCLUDED.cuisine,
  delivery_minutes = EXCLUDED.delivery_minutes,
  image_url = EXCLUDED.image_url;

DELETE FROM restaurant_dishes;

INSERT INTO restaurant_dishes (restaurant_id, name, description, price, is_veg, category, image_url) VALUES
  (1, 'Andhra Chicken Curry', 'Slow-cooked spicy gravy with tender chicken, served with steamed rice.', 390, false, 'Main Course', 'https://images.pexels.com/photos/2474661/pexels-photo-2474661.jpeg?auto=compress&cs=tinysrgb&w=500'),
  (1, 'Hyderabadi Chicken Dum Biryani', 'Fragrant long-grain rice layered with marinated chicken and saffron.', 420, false, 'Biryani', 'https://images.pexels.com/photos/1624487/pexels-photo-1624487.jpeg?auto=compress&cs=tinysrgb&w=500'),
  (1, 'Guntur Paneer', 'Paneer tikka in a fiery Guntur chilli masala.', 320, true, 'Main Course', 'https://images.pexels.com/photos/958545/pexels-photo-958545.jpeg?auto=compress&cs=tinysrgb&w=500'),
  (1, 'Butter Naan', 'Tandoor-baked soft naan brushed with butter.', 65, true, 'Breads', 'https://images.pexels.com/photos/2474661/pexels-photo-2474661.jpeg?auto=compress&cs=tinysrgb&w=500'),

  (2, 'Masala Dosa', 'Golden crisp dosa filled with spiced potato masala.', 95, true, 'South Indian', 'https://images.pexels.com/photos/958545/pexels-photo-958545.jpeg?auto=compress&cs=tinysrgb&w=500'),
  (2, 'Ghee Roast Dosa', 'Extra-crisp dosa finished with pure ghee.', 120, true, 'South Indian', 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=500&q=75'),
  (2, 'Idli Vada', 'Two soft idlis with a crisp medu vada, sambar and chutneys.', 75, true, 'Breakfast', 'https://images.unsplash.com/photo-1630383249896-424e482df921?w=500&q=75'),
  (2, 'Filter Coffee', 'Strong South Indian decoction with frothy milk.', 40, true, 'Beverages', 'https://images.pexels.com/photos/312418/pexels-photo-312418.jpeg?auto=compress&cs=tinysrgb&w=500'),

  (4, 'Toit Special Pizza', 'Thin-crust pizza with roasted peppers, cheese and house seasoning.', 520, true, 'Mains', 'https://images.pexels.com/photos/2097090/pexels-photo-2097090.jpeg?auto=compress&cs=tinysrgb&w=500'),
  (4, 'Classic Margherita', 'Tomato sauce, fresh mozzarella and basil on a crisp crust.', 460, true, 'Mains', 'https://images.pexels.com/photos/315755/pexels-photo-315755.jpeg?auto=compress&cs=tinysrgb&w=500'),
  (4, 'Peri Peri Chicken Wings', 'Crispy wings tossed in smoky peri peri spice.', 440, false, 'Starters', 'https://images.pexels.com/photos/1624487/pexels-photo-1624487.jpeg?auto=compress&cs=tinysrgb&w=500'),
  (4, 'Craft Beer', 'Rotating house-brewed draft pint.', 350, true, 'Beverages', 'https://images.pexels.com/photos/1565982/pexels-photo-1565982.jpeg?auto=compress&cs=tinysrgb&w=500'),

  (5, 'Mushroom Cheese Burger', 'Juicy mushroom patty with melted cheese and truffle mayo.', 340, true, 'Burgers', 'https://images.pexels.com/photos/1639557/pexels-photo-1639557.jpeg?auto=compress&cs=tinysrgb&w=500'),
  (5, 'Chicken Steak Burger', 'Grilled chicken breast with lettuce and house sauce, plus fries.', 380, false, 'Burgers', 'https://images.pexels.com/photos/70497/pexels-photo-70497.jpeg?auto=compress&cs=tinysrgb&w=500'),
  (5, 'Death by Chocolate', 'Layered chocolate brownie cake with hot fudge and fruit.', 280, true, 'Desserts', 'https://images.pexels.com/photos/1099680/pexels-photo-1099680.jpeg?auto=compress&cs=tinysrgb&w=500'),
  (5, 'Dirty Chocolate Shake', 'Thick chocolate shake with cookie crumble.', 260, true, 'Beverages', 'https://images.pexels.com/photos/302899/pexels-photo-302899.jpeg?auto=compress&cs=tinysrgb&w=500'),

  (10, 'Mangalorean Ghee Roast', 'Fiery roasted chicken in ghee and Byadgi chilli masala.', 620, false, 'Coastal Specials', 'https://images.pexels.com/photos/1624487/pexels-photo-1624487.jpeg?auto=compress&cs=tinysrgb&w=500'),
  (10, 'Konkani Fish Curry', 'Tangy coconut-based curry with fresh catch of the day.', 680, false, 'Coastal Specials', 'https://images.pexels.com/photos/2474661/pexels-photo-2474661.jpeg?auto=compress&cs=tinysrgb&w=500'),
  (10, 'Prawn Balchao', 'Spicy pickled prawns with a hint of vinegar.', 720, false, 'Coastal Specials', 'https://images.pexels.com/photos/958545/pexels-photo-958545.jpeg?auto=compress&cs=tinysrgb&w=500'),
  (10, 'Neer Dosa', 'Delicate rice lace dosa served with coconut chutney.', 240, true, 'South Indian', 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=500&q=75');

SELECT setval(pg_get_serial_sequence('restaurants', 'id'), GREATEST(10, (SELECT max(id) FROM restaurants)));
SELECT setval(pg_get_serial_sequence('reviews', 'id'), GREATEST(127, (SELECT max(id) FROM reviews)));
SELECT setval(pg_get_serial_sequence('reports', 'id'), GREATEST(1, (SELECT coalesce(max(id), 1) FROM reports)));
SELECT setval(pg_get_serial_sequence('restaurant_dishes', 'id'), GREATEST(1, (SELECT coalesce(max(id), 1) FROM restaurant_dishes)));
