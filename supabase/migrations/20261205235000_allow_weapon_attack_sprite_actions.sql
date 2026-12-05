-- Expand allowed actions in survival_sprite_animations to include 5 weapon-specific attack animations
ALTER TABLE public.survival_sprite_animations DROP CONSTRAINT IF EXISTS survival_sprite_animations_action_check;
ALTER TABLE public.survival_sprite_animations ADD CONSTRAINT survival_sprite_animations_action_check CHECK (
  action IN (
    'idle', 'walk', 'gather', 'attack', 'chop', 'talk', 'poop', 'pick_nose', 'nose_pick', 'celebrate', 'hurt',
    'attack_dagger', 'attack_axe', 'attack_club', 'attack_spear', 'attack_bow',
    'scale'
  )
);
