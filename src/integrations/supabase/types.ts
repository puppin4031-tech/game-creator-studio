export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      crafting_recipes: {
        Row: {
          bonus_type: string | null
          bonus_value: number | null
          created_at: string
          id: string
          level_required: number
          required_materials: NonNullable<Json>
          result_description: string | null
          result_item_icon: string
          result_item_name: string
          result_item_type: string
          xp_reward: number
        }
        ComputedFields: never
        Insert: {
          bonus_type?: string | null
          bonus_value?: number | null
          created_at?: string
          id?: string
          level_required?: number
          required_materials?: NonNullable<Json>
          result_description?: string | null
          result_item_icon?: string
          result_item_name: string
          result_item_type?: string
          xp_reward?: number
        }
        Update: {
          bonus_type?: string | null
          bonus_value?: number | null
          created_at?: string
          id?: string
          level_required?: number
          required_materials?: NonNullable<Json>
          result_description?: string | null
          result_item_icon?: string
          result_item_name?: string
          result_item_type?: string
          xp_reward?: number
        }
        Relationships: []
      }
      game_logs: {
        Row: {
          action: string
          created_at: string
          floor: number | null
          id: string
          spot_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          floor?: number | null
          id?: string
          spot_id?: string | null
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          floor?: number | null
          id?: string
          spot_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_logs_spot_id_fkey"
            columns: ["spot_id"]
            isOneToOne: false
            referencedRelation: "spots"
            referencedColumns: ["id"]
          },
        ]
      }
      global_spawns: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          item_icon: string
          item_type: string
          last_collected_at: string | null
          last_collected_by: string | null
          location: unknown
          rarity: string
          respawn_seconds: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          item_icon?: string
          item_type: string
          last_collected_at?: string | null
          last_collected_by?: string | null
          location: unknown
          rarity?: string
          respawn_seconds?: number
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          item_icon?: string
          item_type?: string
          last_collected_at?: string | null
          last_collected_by?: string | null
          location?: unknown
          rarity?: string
          respawn_seconds?: number
        }
        Relationships: []
      }
      missions: {
        Row: {
          created_at: string
          creator_id: string
          description: string | null
          floor: number
          id: string
          latitude: number
          longitude: number
          qr_code_info: string | null
          quiz_content: string | null
          region_id: string
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          creator_id: string
          description?: string | null
          floor?: number
          id?: string
          latitude: number
          longitude: number
          qr_code_info?: string | null
          quiz_content?: string | null
          region_id: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          creator_id?: string
          description?: string | null
          floor?: number
          id?: string
          latitude?: number
          longitude?: number
          qr_code_info?: string | null
          quiz_content?: string | null
          region_id?: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "missions_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          assigned_region: string | null
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_region?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          assigned_region?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_assigned_region_fkey"
            columns: ["assigned_region"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      regions: {
        Row: {
          bounds_east: number
          bounds_north: number
          bounds_south: number
          bounds_west: number
          center_lat: number
          center_lng: number
          created_at: string
          description: string | null
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          bounds_east: number
          bounds_north: number
          bounds_south: number
          bounds_west: number
          center_lat: number
          center_lng: number
          created_at?: string
          description?: string | null
          id?: string
          name: string
        }
        Update: {
          bounds_east?: number
          bounds_north?: number
          bounds_south?: number
          bounds_west?: number
          center_lat?: number
          center_lng?: number
          created_at?: string
          description?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      spot_elements: {
        Row: {
          created_at: string
          creator_id: string
          id: string
          latitude: number
          longitude: number
          spot_id: string
          theme_element_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          creator_id: string
          id?: string
          latitude: number
          longitude: number
          spot_id: string
          theme_element_id: string
        }
        Update: {
          created_at?: string
          creator_id?: string
          id?: string
          latitude?: number
          longitude?: number
          spot_id?: string
          theme_element_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "spot_elements_spot_id_fkey"
            columns: ["spot_id"]
            isOneToOne: false
            referencedRelation: "spots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "spot_elements_theme_element_id_fkey"
            columns: ["theme_element_id"]
            isOneToOne: false
            referencedRelation: "theme_elements"
            referencedColumns: ["id"]
          },
        ]
      }
      spots: {
        Row: {
          bounds_east: number | null
          bounds_north: number | null
          bounds_south: number | null
          bounds_west: number | null
          created_at: string
          creator_id: string | null
          description: string | null
          floor: number
          hint_text: string | null
          id: string
          is_active: boolean
          item_icon: string | null
          item_name: string | null
          latitude: number
          longitude: number
          name: string
          quest_id: string | null
          theme_id: string | null
        }
        ComputedFields: never
        Insert: {
          bounds_east?: number | null
          bounds_north?: number | null
          bounds_south?: number | null
          bounds_west?: number | null
          created_at?: string
          creator_id?: string | null
          description?: string | null
          floor?: number
          hint_text?: string | null
          id?: string
          is_active?: boolean
          item_icon?: string | null
          item_name?: string | null
          latitude: number
          longitude: number
          name: string
          quest_id?: string | null
          theme_id?: string | null
        }
        Update: {
          bounds_east?: number | null
          bounds_north?: number | null
          bounds_south?: number | null
          bounds_west?: number | null
          created_at?: string
          creator_id?: string | null
          description?: string | null
          floor?: number
          hint_text?: string | null
          id?: string
          is_active?: boolean
          item_icon?: string | null
          item_name?: string | null
          latitude?: number
          longitude?: number
          name?: string
          quest_id?: string | null
          theme_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "spots_theme_id_fkey"
            columns: ["theme_id"]
            isOneToOne: false
            referencedRelation: "themes"
            referencedColumns: ["id"]
          },
        ]
      }
      support_inquiries: {
        Row: {
          admin_reply: string | null
          category: string
          created_at: string
          email: string | null
          id: string
          message: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_reply?: string | null
          category?: string
          created_at?: string
          email?: string | null
          id?: string
          message: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_reply?: string | null
          category?: string
          created_at?: string
          email?: string | null
          id?: string
          message?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      survival_ai_access_state: {
        Row: {
          blocked_at: string
          id: string
          message: string
          status_code: number
        }
        ComputedFields: never
        Insert: {
          blocked_at?: string
          id: string
          message: string
          status_code?: number
        }
        Update: {
          blocked_at?: string
          id?: string
          message?: string
          status_code?: number
        }
        Relationships: []
      }
      survival_ai_daily_usage: {
        Row: {
          client_hash: string
          request_count: number
          usage_date: string
        }
        ComputedFields: never
        Insert: {
          client_hash: string
          request_count?: number
          usage_date?: string
        }
        Update: {
          client_hash?: string
          request_count?: number
          usage_date?: string
        }
        Relationships: []
      }
      survival_ai_request_throttle: {
        Row: {
          client_hash: string
          last_requested_at: string
        }
        ComputedFields: never
        Insert: {
          client_hash: string
          last_requested_at?: string
        }
        Update: {
          client_hash?: string
          last_requested_at?: string
        }
        Relationships: []
      }
      survival_custom_mobs: {
        Row: {
          atk: number
          hp: number
          is_active: boolean
          mob_id: string
          name: string
          spawn_weight: number
          temper: string
          updated_at: string
          updated_by: string | null
          xp: number
        }
        ComputedFields: never
        Insert: {
          atk?: number
          hp?: number
          is_active?: boolean
          mob_id: string
          name: string
          spawn_weight?: number
          temper?: string
          updated_at?: string
          updated_by?: string | null
          xp?: number
        }
        Update: {
          atk?: number
          hp?: number
          is_active?: boolean
          mob_id?: string
          name?: string
          spawn_weight?: number
          temper?: string
          updated_at?: string
          updated_by?: string | null
          xp?: number
        }
        Relationships: []
      }
      survival_custom_pets: {
        Row: {
          hatch_meters: number
          hatch_mode: string
          hatch_steps: number
          is_active: boolean
          max_speed_kmh: number
          name: string
          pet_id: string
          updated_at: string
          updated_by: string | null
          weight: number
        }
        ComputedFields: never
        Insert: {
          hatch_meters?: number
          hatch_mode?: string
          hatch_steps?: number
          is_active?: boolean
          max_speed_kmh?: number
          name: string
          pet_id: string
          updated_at?: string
          updated_by?: string | null
          weight?: number
        }
        Update: {
          hatch_meters?: number
          hatch_mode?: string
          hatch_steps?: number
          is_active?: boolean
          max_speed_kmh?: number
          name?: string
          pet_id?: string
          updated_at?: string
          updated_by?: string | null
          weight?: number
        }
        Relationships: []
      }
      survival_invention_credits: {
        Row: {
          bonus: number
          day_key: string
          fragments: number
          free_left: number
          invite_claimed: boolean
          last_walk_claim_at: string | null
          reservation: string | null
          reserved_at: string | null
          timer_started_at: string | null
          user_id: string
          walk_claims: number
          walk_mark: number
        }
        ComputedFields: never
        Insert: {
          bonus?: number
          day_key: string
          fragments?: number
          free_left?: number
          invite_claimed?: boolean
          last_walk_claim_at?: string | null
          reservation?: string | null
          reserved_at?: string | null
          timer_started_at?: string | null
          user_id: string
          walk_claims?: number
          walk_mark?: number
        }
        Update: {
          bonus?: number
          day_key?: string
          fragments?: number
          free_left?: number
          invite_claimed?: boolean
          last_walk_claim_at?: string | null
          reservation?: string | null
          reserved_at?: string | null
          timer_started_at?: string | null
          user_id?: string
          walk_claims?: number
          walk_mark?: number
        }
        Relationships: []
      }
      survival_item_catalog: {
        Row: {
          category: string
          description: string
          image_path: string | null
          is_custom: boolean
          item_id: string
          name: string
          rarity: string
          updated_at: string
          updated_by: string | null
          weight: number
        }
        ComputedFields: never
        Insert: {
          category?: string
          description?: string
          image_path?: string | null
          is_custom?: boolean
          item_id: string
          name: string
          rarity?: string
          updated_at?: string
          updated_by?: string | null
          weight?: number
        }
        Update: {
          category?: string
          description?: string
          image_path?: string | null
          is_custom?: boolean
          item_id?: string
          name?: string
          rarity?: string
          updated_at?: string
          updated_by?: string | null
          weight?: number
        }
        Relationships: []
      }
      survival_saves: {
        Row: {
          payload: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          payload: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          payload?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      survival_sprite_animations: {
        Row: {
          action: string
          character_key: string
          fps: number
          frame_count: number
          id: string
          image_path: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          character_key?: string
          fps: number
          frame_count: number
          id?: string
          image_path: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          action?: string
          character_key?: string
          fps?: number
          frame_count?: number
          id?: string
          image_path?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      survival_tributes: {
        Row: {
          claimed_at: string | null
          count: number
          created_at: string
          id: string
          item_id: string
          lord_id: string
          vassal_id: string
          vassal_name: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string | null
          count?: number
          created_at?: string
          id?: string
          item_id: string
          lord_id: string
          vassal_id: string
          vassal_name?: string
        }
        Update: {
          claimed_at?: string | null
          count?: number
          created_at?: string
          id?: string
          item_id?: string
          lord_id?: string
          vassal_id?: string
          vassal_name?: string
        }
        Relationships: []
      }
      survival_vassals: {
        Row: {
          created_at: string
          last_tribute_on: string | null
          lord_id: string
          lord_name: string
          vassal_id: string
          vassal_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          last_tribute_on?: string | null
          lord_id: string
          lord_name?: string
          vassal_id: string
          vassal_name?: string
        }
        Update: {
          created_at?: string
          last_tribute_on?: string | null
          lord_id?: string
          lord_name?: string
          vassal_id?: string
          vassal_name?: string
        }
        Relationships: []
      }
      tag_messages: {
        Row: {
          channel: string
          created_at: string
          id: string
          message: string
          room_id: string
          sender_nickname: string
        }
        ComputedFields: never
        Insert: {
          channel?: string
          created_at?: string
          id?: string
          message: string
          room_id: string
          sender_nickname: string
        }
        Update: {
          channel?: string
          created_at?: string
          id?: string
          message?: string
          room_id?: string
          sender_nickname?: string
        }
        Relationships: [
          {
            foreignKeyName: "tag_messages_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "tag_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      tag_players: {
        Row: {
          id: string
          is_caught: boolean
          is_host: boolean
          latitude: number | null
          longitude: number | null
          nickname: string
          room_id: string
          team: number | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          is_caught?: boolean
          is_host?: boolean
          latitude?: number | null
          longitude?: number | null
          nickname: string
          room_id: string
          team?: number | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          id?: string
          is_caught?: boolean
          is_host?: boolean
          latitude?: number | null
          longitude?: number | null
          nickname?: string
          room_id?: string
          team?: number | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tag_players_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "tag_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      tag_rooms: {
        Row: {
          created_at: string
          game_mode: string
          host_id: string
          id: string
          owner_id: string | null
          room_code: string
          started_at: string | null
          status: string
          team1_name: string
          team2_name: string
          timer_seconds: number
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          game_mode?: string
          host_id: string
          id?: string
          owner_id?: string | null
          room_code: string
          started_at?: string | null
          status?: string
          team1_name?: string
          team2_name?: string
          timer_seconds?: number
          title: string
        }
        Update: {
          created_at?: string
          game_mode?: string
          host_id?: string
          id?: string
          owner_id?: string | null
          room_code?: string
          started_at?: string | null
          status?: string
          team1_name?: string
          team2_name?: string
          timer_seconds?: number
          title?: string
        }
        Relationships: []
      }
      theme_elements: {
        Row: {
          content: Json | null
          created_at: string
          description: string | null
          element_type: Database["public"]["Enums"]["theme_element_type"]
          icon: string | null
          id: string
          image_url: string | null
          sort_order: number | null
          theme_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          content?: Json | null
          created_at?: string
          description?: string | null
          element_type: Database["public"]["Enums"]["theme_element_type"]
          icon?: string | null
          id?: string
          image_url?: string | null
          sort_order?: number | null
          theme_id: string
          title: string
        }
        Update: {
          content?: Json | null
          created_at?: string
          description?: string | null
          element_type?: Database["public"]["Enums"]["theme_element_type"]
          icon?: string | null
          id?: string
          image_url?: string | null
          sort_order?: number | null
          theme_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "theme_elements_theme_id_fkey"
            columns: ["theme_id"]
            isOneToOne: false
            referencedRelation: "themes"
            referencedColumns: ["id"]
          },
        ]
      }
      themes: {
        Row: {
          category: Database["public"]["Enums"]["theme_category"]
          color_primary: string | null
          color_secondary: string | null
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          thumbnail_url: string | null
        }
        ComputedFields: never
        Insert: {
          category: Database["public"]["Enums"]["theme_category"]
          color_primary?: string | null
          color_secondary?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          thumbnail_url?: string | null
        }
        Update: {
          category?: Database["public"]["Enums"]["theme_category"]
          color_primary?: string | null
          color_secondary?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          thumbnail_url?: string | null
        }
        Relationships: []
      }
      treasure_items: {
        Row: {
          challenge_type: string
          created_at: string
          found_at: string | null
          found_by: string | null
          id: string
          keyword: string
          latitude: number
          longitude: number
          points: number
          puzzle_grid_size: number
          puzzle_image_url: string | null
          quiz_answer: string
          quiz_question: string
          room_id: string
          treasure_subtype: string | null
        }
        ComputedFields: never
        Insert: {
          challenge_type?: string
          created_at?: string
          found_at?: string | null
          found_by?: string | null
          id?: string
          keyword: string
          latitude: number
          longitude: number
          points?: number
          puzzle_grid_size?: number
          puzzle_image_url?: string | null
          quiz_answer: string
          quiz_question: string
          room_id: string
          treasure_subtype?: string | null
        }
        Update: {
          challenge_type?: string
          created_at?: string
          found_at?: string | null
          found_by?: string | null
          id?: string
          keyword?: string
          latitude?: number
          longitude?: number
          points?: number
          puzzle_grid_size?: number
          puzzle_image_url?: string | null
          quiz_answer?: string
          quiz_question?: string
          room_id?: string
          treasure_subtype?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "treasure_items_found_by_fkey"
            columns: ["found_by"]
            isOneToOne: false
            referencedRelation: "tag_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treasure_items_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "tag_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      user_inventory: {
        Row: {
          acquired_at: string
          id: string
          item_icon: string | null
          item_name: string
          item_type: string
          quantity: number
          spot_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          acquired_at?: string
          id?: string
          item_icon?: string | null
          item_name: string
          item_type?: string
          quantity?: number
          spot_id?: string | null
          user_id: string
        }
        Update: {
          acquired_at?: string
          id?: string
          item_icon?: string | null
          item_name?: string
          item_type?: string
          quantity?: number
          spot_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_inventory_spot_id_fkey"
            columns: ["spot_id"]
            isOneToOne: false
            referencedRelation: "spots"
            referencedColumns: ["id"]
          },
        ]
      }
      user_stats: {
        Row: {
          created_at: string
          current_xp: number
          id: string
          level: number
          total_distance: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_xp?: number
          id?: string
          level?: number
          total_distance?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_xp?: number
          id?: string
          level?: number
          total_distance?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      become_survival_vassal: {
        Args: { _lord: string; _lord_name: string; _vassal_name: string }
        Returns: boolean
      }
      claim_survival_ai_daily: {
        Args: { p_client_hash: string; p_limit: number }
        Returns: boolean
      }
      claim_survival_ai_request: {
        Args: { p_client_hash: string }
        Returns: boolean
      }
      claim_survival_tributes: {
        Args: Record<PropertyKey, never>
        Returns: {
          count: number
          item_id: string
          vassal_name: string
        }[]
      }
      collect_global_spawn: {
        Args: { _lat: number; _lng: number; _spawn_id: string }
        Returns: Json
      }
      craft_recipe: { Args: { _recipe_id: string }; Returns: Json }
      get_nearby_spawns: {
        Args: { _lat: number; _lng: number; _radius_m?: number }
        Returns: {
          created_at: string
          id: string
          is_active: boolean
          item_icon: string
          item_type: string
          last_collected_at: string | null
          last_collected_by: string | null
          location: unknown
          rarity: string
          respawn_seconds: number
        }[]
        SetofOptions: {
          from: "*"
          to: "global_spawns"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_user_region: { Args: { _user_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_tag_room_member: { Args: { _room: string }; Returns: boolean }
      is_tag_room_owner: { Args: { _room: string }; Returns: boolean }
      pay_survival_tribute: { Args: Record<PropertyKey, never>; Returns: Json }
      survival_invention_credit_action: {
        Args: { p_action: string; p_token?: string; p_user: string }
        Returns: Json
      }
    }
    Enums: {
      app_role: "main_admin" | "sub_admin"
      theme_category: "biblical" | "historical" | "fantasy" | "nature"
      theme_element_type: "item" | "quiz" | "puzzle" | "story"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["main_admin", "sub_admin"],
      theme_category: ["biblical", "historical", "fantasy", "nature"],
      theme_element_type: ["item", "quiz", "puzzle", "story"],
    },
  },
} as const
