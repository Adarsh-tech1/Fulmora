INSERT INTO categories (name, slug, description) VALUES
('Paint & Wall', 'paint-wall', 'Paint, primers, wallpaper and decorating supplies'),
('Lighting', 'lighting', 'Indoor and outdoor lighting fixtures'),
('Furniture', 'furniture', 'Furniture for home and workspace'),
('Tools & Hardware', 'tools-hardware', 'Tools and hardware for DIY projects'),
('Flooring', 'flooring', 'Flooring and installation supplies'),
('Electrical', 'electrical', 'Electrical fittings and accessories'),
('Plumbing', 'plumbing', 'Plumbing materials and fixtures')
ON DUPLICATE KEY UPDATE id = id;
