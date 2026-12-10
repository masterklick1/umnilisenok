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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      access_request_preferences: {
        Row: {
          language: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          language: string
          user_id: string
        }
        Update: {
          language?: string
          user_id?: string
        }
        Relationships: []
      }
      achievements: {
        Row: {
          category: string
          created_at: string | null
          description: string
          icon: string
          id: string
          requirement_type: string
          requirement_value: number
          reward_stars: number
          title: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string | null
          description: string
          icon: string
          id?: string
          requirement_type: string
          requirement_value: number
          reward_stars?: number
          title: string
        }
        Update: {
          category?: string
          created_at?: string | null
          description?: string
          icon?: string
          id?: string
          requirement_type?: string
          requirement_value?: number
          reward_stars?: number
          title?: string
        }
        Relationships: []
      }
      backup_child_locations: {
        Row: {
          accuracy: number | null
          battery_level: number | null
          child_id: string | null
          created_at: string | null
          id: string | null
          latitude: number | null
          longitude: number | null
        }
        ComputedFields: never
        Insert: {
          accuracy?: number | null
          battery_level?: number | null
          child_id?: string | null
          created_at?: string | null
          id?: string | null
          latitude?: number | null
          longitude?: number | null
        }
        Update: {
          accuracy?: number | null
          battery_level?: number | null
          child_id?: string | null
          created_at?: string | null
          id?: string | null
          latitude?: number | null
          longitude?: number | null
        }
        Relationships: []
      }
      child_access_requests: {
        Row: {
          child_id: string
          id: string
          last_requested_at: string
          parent_id: string
          section: string
          status: string
        }
        ComputedFields: never
        Insert: {
          child_id: string
          id?: string
          last_requested_at?: string
          parent_id: string
          section: string
          status?: string
        }
        Update: {
          child_id?: string
          id?: string
          last_requested_at?: string
          parent_id?: string
          section?: string
          status?: string
        }
        Relationships: []
      }
      child_activity: {
        Row: {
          activity_type: string
          child_id: string
          created_at: string | null
          details: Json | null
          id: string
          page_path: string | null
        }
        ComputedFields: never
        Insert: {
          activity_type: string
          child_id: string
          created_at?: string | null
          details?: Json | null
          id?: string
          page_path?: string | null
        }
        Update: {
          activity_type?: string
          child_id?: string
          created_at?: string | null
          details?: Json | null
          id?: string
          page_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "child_activity_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      child_analysis: {
        Row: {
          child_id: string
          id: string
          last_analyzed_at: string | null
          recommendations: string | null
          strengths: Json | null
          updated_at: string | null
          weaknesses: Json | null
        }
        ComputedFields: never
        Insert: {
          child_id: string
          id?: string
          last_analyzed_at?: string | null
          recommendations?: string | null
          strengths?: Json | null
          updated_at?: string | null
          weaknesses?: Json | null
        }
        Update: {
          child_id?: string
          id?: string
          last_analyzed_at?: string | null
          recommendations?: string | null
          strengths?: Json | null
          updated_at?: string | null
          weaknesses?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "child_analysis_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      child_invites: {
        Row: {
          child_first_name: string
          child_id: string | null
          code: string
          created_at: string
          expires_at: string
          id: string
          parent_id: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          child_first_name: string
          child_id?: string | null
          code: string
          created_at?: string
          expires_at?: string
          id?: string
          parent_id: string
          used_at?: string | null
        }
        Update: {
          child_first_name?: string
          child_id?: string | null
          code?: string
          created_at?: string
          expires_at?: string
          id?: string
          parent_id?: string
          used_at?: string | null
        }
        Relationships: []
      }
      child_locations: {
        Row: {
          accuracy: number | null
          battery_level: number | null
          child_id: string
          created_at: string
          device_source: string
          id: string
          latitude: number
          longitude: number
        }
        ComputedFields: never
        Insert: {
          accuracy?: number | null
          battery_level?: number | null
          child_id: string
          created_at?: string
          device_source?: string
          id?: string
          latitude: number
          longitude: number
        }
        Update: {
          accuracy?: number | null
          battery_level?: number | null
          child_id?: string
          created_at?: string
          device_source?: string
          id?: string
          latitude?: number
          longitude?: number
        }
        Relationships: []
      }
      child_saved_places: {
        Row: {
          address: string | null
          child_id: string
          created_at: string
          emoji: string
          id: string
          latitude: number
          longitude: number
          name: string
          notify_enabled: boolean
          place_key: string
          radius_m: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          child_id: string
          created_at?: string
          emoji?: string
          id?: string
          latitude: number
          longitude: number
          name: string
          notify_enabled?: boolean
          place_key?: string
          radius_m?: number
          updated_at?: string
        }
        Update: {
          address?: string | null
          child_id?: string
          created_at?: string
          emoji?: string
          id?: string
          latitude?: number
          longitude?: number
          name?: string
          notify_enabled?: boolean
          place_key?: string
          radius_m?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "child_saved_places_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      child_settings: {
        Row: {
          child_id: string
          geofence_enabled: boolean
          geofence_lat: number | null
          geofence_lng: number | null
          geofence_radius_m: number
          location_enabled: boolean
          location_interval_seconds: number
          school_end: string
          school_mode_enabled: boolean
          school_start: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          child_id: string
          geofence_enabled?: boolean
          geofence_lat?: number | null
          geofence_lng?: number | null
          geofence_radius_m?: number
          location_enabled?: boolean
          location_interval_seconds?: number
          school_end?: string
          school_mode_enabled?: boolean
          school_start?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          child_id?: string
          geofence_enabled?: boolean
          geofence_lat?: number | null
          geofence_lng?: number | null
          geofence_radius_m?: number
          location_enabled?: boolean
          location_interval_seconds?: number
          school_end?: string
          school_mode_enabled?: boolean
          school_start?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      gallery_items: {
        Row: {
          category: string
          created_at: string | null
          id: string
          image_data: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string | null
          id?: string
          image_data: string
          title: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string | null
          id?: string
          image_data?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gallery_items_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      game_sessions: {
        Row: {
          child_id: string
          created_at: string | null
          current_turn: string | null
          game_state: NonNullable<Json>
          game_type: string
          id: string
          parent_id: string
          status: string | null
          updated_at: string | null
          winner_id: string | null
        }
        ComputedFields: never
        Insert: {
          child_id: string
          created_at?: string | null
          current_turn?: string | null
          game_state: NonNullable<Json>
          game_type: string
          id?: string
          parent_id: string
          status?: string | null
          updated_at?: string | null
          winner_id?: string | null
        }
        Update: {
          child_id?: string
          created_at?: string | null
          current_turn?: string | null
          game_state?: NonNullable<Json>
          game_type?: string
          id?: string
          parent_id?: string
          status?: string | null
          updated_at?: string | null
          winner_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "game_sessions_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_sessions_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_sessions_winner_id_fkey"
            columns: ["winner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      garden_harvests: {
        Row: {
          harvested_at: string
          id: string
          planted_at: string
          seed: string
          stars: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          harvested_at?: string
          id?: string
          planted_at: string
          seed: string
          stars: number
          user_id: string
        }
        Update: {
          harvested_at?: string
          id?: string
          planted_at?: string
          seed?: string
          stars?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "garden_harvests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      garden_plots: {
        Row: {
          id: string
          last_watered_at: string | null
          planted_at: string
          seed: string
          slot: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          last_watered_at?: string | null
          planted_at?: string
          seed: string
          slot: number
          user_id: string
        }
        Update: {
          id?: string
          last_watered_at?: string | null
          planted_at?: string
          seed?: string
          slot?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "garden_plots_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      geofence_events: {
        Row: {
          child_id: string
          created_at: string
          distance_m: number | null
          event_type: string
          id: string
          latitude: number
          longitude: number
        }
        ComputedFields: never
        Insert: {
          child_id: string
          created_at?: string
          distance_m?: number | null
          event_type: string
          id?: string
          latitude: number
          longitude: number
        }
        Update: {
          child_id?: string
          created_at?: string
          distance_m?: number | null
          event_type?: string
          id?: string
          latitude?: number
          longitude?: number
        }
        Relationships: []
      }
      lavatop_checkout_intents: {
        Row: {
          buyer_email: string
          contract_id: string | null
          created_at: string
          currency: string
          id: string
          offer_id: string
          payment_url: string | null
          periodicity: string
          state: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          buyer_email: string
          contract_id?: string | null
          created_at?: string
          currency?: string
          id?: string
          offer_id: string
          payment_url?: string | null
          periodicity: string
          state?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          buyer_email?: string
          contract_id?: string | null
          created_at?: string
          currency?: string
          id?: string
          offer_id?: string
          payment_url?: string | null
          periodicity?: string
          state?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      lavatop_subscriptions: {
        Row: {
          access_until: string | null
          buyer_email: string
          cancelled_at: string | null
          created_at: string
          last_event_at: string
          parent_contract_id: string
          periodicity: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          access_until?: string | null
          buyer_email: string
          cancelled_at?: string | null
          created_at?: string
          last_event_at: string
          parent_contract_id: string
          periodicity: string
          status: string
          updated_at?: string
          user_id: string
        }
        Update: {
          access_until?: string | null
          buyer_email?: string
          cancelled_at?: string | null
          created_at?: string
          last_event_at?: string
          parent_contract_id?: string
          periodicity?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      lavatop_webhook_events: {
        Row: {
          contract_id: string | null
          event_key: string
          event_type: string
          processed_at: string
        }
        ComputedFields: never
        Insert: {
          contract_id?: string | null
          event_key: string
          event_type: string
          processed_at?: string
        }
        Update: {
          contract_id?: string | null
          event_key?: string
          event_type?: string
          processed_at?: string
        }
        Relationships: []
      }
      learning_progress: {
        Row: {
          child_id: string
          first_learned_at: string
          id: string
          item: string
          subject: string
          times_correct: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          child_id: string
          first_learned_at?: string
          id?: string
          item: string
          subject: string
          times_correct?: number
          updated_at?: string
        }
        Update: {
          child_id?: string
          first_learned_at?: string
          id?: string
          item?: string
          subject?: string
          times_correct?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_progress_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      manual_payments: {
        Row: {
          amount: string
          approve_token: string
          approved_at: string | null
          created_at: string
          email: string | null
          id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: string
          approve_token?: string
          approved_at?: string | null
          created_at?: string
          email?: string | null
          id?: string
          status?: string
          user_id: string
        }
        Update: {
          amount?: string
          approve_token?: string
          approved_at?: string | null
          created_at?: string
          email?: string | null
          id?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      monitoring_requests: {
        Row: {
          child_id: string
          created_at: string
          fulfilled_at: string | null
          id: string
          parent_id: string
          request_type: string
          result_data: Json | null
          result_path: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          child_id: string
          created_at?: string
          fulfilled_at?: string | null
          id?: string
          parent_id: string
          request_type: string
          result_data?: Json | null
          result_path?: string | null
          status?: string
        }
        Update: {
          child_id?: string
          created_at?: string
          fulfilled_at?: string | null
          id?: string
          parent_id?: string
          request_type?: string
          result_data?: Json | null
          result_path?: string | null
          status?: string
        }
        Relationships: []
      }
      paddle_customers: {
        Row: {
          customer_id: string
          email: string
          environment: string
          paddle_updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          customer_id: string
          email: string
          environment: string
          paddle_updated_at: string
          user_id?: string | null
        }
        Update: {
          customer_id?: string
          email?: string
          environment?: string
          paddle_updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      paddle_membership_checkouts: {
        Row: {
          price_id: string
          product_id: string
          state: string
          transaction_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          price_id: string
          product_id: string
          state?: string
          transaction_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          price_id?: string
          product_id?: string
          state?: string
          transaction_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      paddle_purchases: {
        Row: {
          completed_at: string | null
          created_at: string
          customer_id: string
          environment: string
          price_id: string
          transaction_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          customer_id: string
          environment: string
          price_id: string
          transaction_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          customer_id?: string
          environment?: string
          price_id?: string
          transaction_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "paddle_purchases_environment_customer_id_fkey"
            columns: ["environment", "customer_id"]
            isOneToOne: false
            referencedRelation: "paddle_customers"
            referencedColumns: ["environment", "customer_id"]
          },
        ]
      }
      paddle_subscription_transactions: {
        Row: {
          created_at: string
          customer_id: string
          environment: string
          items: NonNullable<Json>
          last_event_at: string
          status: string
          subscription_id: string | null
          transaction_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id: string
          environment: string
          items: NonNullable<Json>
          last_event_at: string
          status: string
          subscription_id?: string | null
          transaction_id: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          environment?: string
          items?: NonNullable<Json>
          last_event_at?: string
          status?: string
          subscription_id?: string | null
          transaction_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "paddle_subscription_transactions_environment_customer_id_fkey"
            columns: ["environment", "customer_id"]
            isOneToOne: false
            referencedRelation: "paddle_customers"
            referencedColumns: ["environment", "customer_id"]
          },
        ]
      }
      paddle_subscriptions: {
        Row: {
          access_until: string | null
          created_at: string
          customer_id: string
          environment: string
          items: NonNullable<Json>
          last_event_at: string
          paddle_created_at: string
          price_id: string
          product_id: string
          scheduled_change_action: string | null
          scheduled_change_at: string | null
          status: string
          subscription_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_until?: string | null
          created_at?: string
          customer_id: string
          environment: string
          items: NonNullable<Json>
          last_event_at: string
          paddle_created_at: string
          price_id: string
          product_id: string
          scheduled_change_action?: string | null
          scheduled_change_at?: string | null
          status: string
          subscription_id: string
          updated_at?: string
        }
        Update: {
          access_until?: string | null
          created_at?: string
          customer_id?: string
          environment?: string
          items?: NonNullable<Json>
          last_event_at?: string
          paddle_created_at?: string
          price_id?: string
          product_id?: string
          scheduled_change_action?: string | null
          scheduled_change_at?: string | null
          status?: string
          subscription_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "paddle_subscriptions_environment_customer_id_fkey"
            columns: ["environment", "customer_id"]
            isOneToOne: false
            referencedRelation: "paddle_customers"
            referencedColumns: ["environment", "customer_id"]
          },
        ]
      }
      parent_child_links: {
        Row: {
          child_id: string
          created_at: string | null
          id: string
          parent_id: string
        }
        ComputedFields: never
        Insert: {
          child_id: string
          created_at?: string | null
          id?: string
          parent_id: string
        }
        Update: {
          child_id?: string
          created_at?: string | null
          id?: string
          parent_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "parent_child_links_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parent_child_links_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      parent_feedback: {
        Row: {
          app_version: string | null
          category: string
          contact_email: string | null
          created_at: string
          id: string
          message: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          app_version?: string | null
          category?: string
          contact_email?: string | null
          created_at?: string
          id?: string
          message: string
          user_id: string
        }
        Update: {
          app_version?: string | null
          category?: string
          contact_email?: string | null
          created_at?: string
          id?: string
          message?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "parent_feedback_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      parent_gifts: {
        Row: {
          child_id: string
          created_at: string
          id: string
          item_ids: string[]
          message: string | null
          opened_at: string | null
          parent_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          child_id: string
          created_at?: string
          id?: string
          item_ids: string[]
          message?: string | null
          opened_at?: string | null
          parent_id: string
          title: string
        }
        Update: {
          child_id?: string
          created_at?: string
          id?: string
          item_ids?: string[]
          message?: string | null
          opened_at?: string | null
          parent_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "parent_gifts_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parent_gifts_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      parent_pins: {
        Row: {
          created_at: string
          pin_hash: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          pin_hash: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          pin_hash?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      pets: {
        Row: {
          created_at: string | null
          icon: string
          id: string
          name: string
          price_stars: number
          species: string
          unlock_achievement_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          icon: string
          id?: string
          name: string
          price_stars?: number
          species: string
          unlock_achievement_id?: string | null
        }
        Update: {
          created_at?: string | null
          icon?: string
          id?: string
          name?: string
          price_stars?: number
          species?: string
          unlock_achievement_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pets_unlock_achievement_id_fkey"
            columns: ["unlock_achievement_id"]
            isOneToOne: false
            referencedRelation: "achievements"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          email: string | null
          first_name: string | null
          id: string
          role: Database["public"]["Enums"]["user_role"] | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          email?: string | null
          first_name?: string | null
          id: string
          role?: Database["public"]["Enums"]["user_role"] | null
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          email?: string | null
          first_name?: string | null
          id?: string
          role?: Database["public"]["Enums"]["user_role"] | null
          updated_at?: string | null
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          last_synced_at: string
          p256dh: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          last_synced_at?: string
          p256dh: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          last_synced_at?: string
          p256dh?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      reading_progress: {
        Row: {
          attempts: number
          child_id: string
          completed_at: string
          created_at: string
          id: string
          lesson_index: number
          level: number
          stars_earned: number
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          child_id: string
          completed_at?: string
          created_at?: string
          id?: string
          lesson_index: number
          level: number
          stars_earned?: number
        }
        Update: {
          attempts?: number
          child_id?: string
          completed_at?: string
          created_at?: string
          id?: string
          lesson_index?: number
          level?: number
          stars_earned?: number
        }
        Relationships: [
          {
            foreignKeyName: "reading_progress_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      room_items: {
        Row: {
          category: string
          created_at: string | null
          description: string | null
          height: number
          icon: string
          id: string
          name: string
          price_stars: number
          unlock_achievement_id: string | null
          unlock_count: number | null
          unlock_subject: string | null
          width: number
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string | null
          description?: string | null
          height?: number
          icon: string
          id?: string
          name: string
          price_stars?: number
          unlock_achievement_id?: string | null
          unlock_count?: number | null
          unlock_subject?: string | null
          width?: number
        }
        Update: {
          category?: string
          created_at?: string | null
          description?: string | null
          height?: number
          icon?: string
          id?: string
          name?: string
          price_stars?: number
          unlock_achievement_id?: string | null
          unlock_count?: number | null
          unlock_subject?: string | null
          width?: number
        }
        Relationships: [
          {
            foreignKeyName: "room_items_unlock_achievement_id_fkey"
            columns: ["unlock_achievement_id"]
            isOneToOne: false
            referencedRelation: "achievements"
            referencedColumns: ["id"]
          },
        ]
      }
      sos_alerts: {
        Row: {
          accuracy: number | null
          child_id: string
          created_at: string
          id: string
          latitude: number | null
          longitude: number | null
          message: string | null
          resolved_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          accuracy?: number | null
          child_id: string
          created_at?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          message?: string | null
          resolved_at?: string | null
          status?: string
        }
        Update: {
          accuracy?: number | null
          child_id?: string
          created_at?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          message?: string | null
          resolved_at?: string | null
          status?: string
        }
        Relationships: []
      }
      streak_bonuses: {
        Row: {
          bonus_day: string
          child_id: string
          created_at: string
          id: string
          stars: number
          streak: number
        }
        ComputedFields: never
        Insert: {
          bonus_day?: string
          child_id: string
          created_at?: string
          id?: string
          stars: number
          streak: number
        }
        Update: {
          bonus_day?: string
          child_id?: string
          created_at?: string
          id?: string
          stars?: number
          streak?: number
        }
        Relationships: [
          {
            foreignKeyName: "streak_bonuses_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      test_access_grants: {
        Row: {
          created_at: string
          note: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          note?: string
          user_id: string
        }
        Update: {
          created_at?: string
          note?: string
          user_id?: string
        }
        Relationships: []
      }
      user_achievements: {
        Row: {
          achievement_id: string
          id: string
          unlocked_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          achievement_id: string
          id?: string
          unlocked_at?: string | null
          user_id: string
        }
        Update: {
          achievement_id?: string
          id?: string
          unlocked_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_achievements_achievement_id_fkey"
            columns: ["achievement_id"]
            isOneToOne: false
            referencedRelation: "achievements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_achievements_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_pets: {
        Row: {
          adopted_at: string | null
          energy: number
          happiness: number
          hunger: number
          id: string
          last_fed_at: string | null
          last_played_at: string | null
          pet_id: string
          pet_name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          adopted_at?: string | null
          energy?: number
          happiness?: number
          hunger?: number
          id?: string
          last_fed_at?: string | null
          last_played_at?: string | null
          pet_id: string
          pet_name: string
          user_id: string
        }
        Update: {
          adopted_at?: string | null
          energy?: number
          happiness?: number
          hunger?: number
          id?: string
          last_fed_at?: string | null
          last_played_at?: string | null
          pet_id?: string
          pet_name?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_pets_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_pets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_progress: {
        Row: {
          created_at: string | null
          daily_streak: number
          experience: number
          game_tickets: number | null
          id: string
          last_activity_date: string | null
          level: number
          stars: number
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          daily_streak?: number
          experience?: number
          game_tickets?: number | null
          id?: string
          last_activity_date?: string | null
          level?: number
          stars?: number
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          daily_streak?: number
          experience?: number
          game_tickets?: number | null
          id?: string
          last_activity_date?: string | null
          level?: number
          stars?: number
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_room_items: {
        Row: {
          id: string
          is_placed: boolean | null
          item_id: string
          position_x: number | null
          position_y: number | null
          purchased_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          is_placed?: boolean | null
          item_id: string
          position_x?: number | null
          position_y?: number | null
          purchased_at?: string | null
          user_id: string
        }
        Update: {
          id?: string
          is_placed?: boolean | null
          item_id?: string
          position_x?: number | null
          position_y?: number | null
          purchased_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_room_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "room_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_room_items_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      adopt_virtual_pet: {
        Args: { p_pet_id: string; p_pet_name: string }
        Returns: boolean
      }
      buy_virtual_home_item: { Args: { p_item_id: string }; Returns: boolean }
      claim_membership_checkout: {
        Args: { p_price_id: string; p_product_id: string; p_user_id: string }
        Returns: Json
      }
      claim_reward_item: { Args: { _item_id: string }; Returns: boolean }
      claim_reward_pet: {
        Args: { _name: string; _pet_id: string }
        Returns: boolean
      }
      claim_streak_bonus: {
        Args: { _child_id: string }
        Returns: {
          bonus: number
          claimed: boolean
          streak: number
        }[]
      }
      claim_young_inspector: { Args: Record<PropertyKey, never>; Returns: Json }
      clear_parent_pin: { Args: Record<PropertyKey, never>; Returns: undefined }
      consume_game_ticket: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      create_child_access_requests: {
        Args: { p_actor: string; p_child: string; p_section: string }
        Returns: Json
      }
      feed_virtual_pet: { Args: { p_user_pet_id: string }; Returns: boolean }
      garden_harvest: { Args: { _slot: number }; Returns: number }
      garden_plant: { Args: { _seed: string; _slot: number }; Returns: boolean }
      garden_seed_info: {
        Args: { _seed: string }
        Returns: Record<string, unknown>
      }
      garden_water: { Args: { _slot: number }; Returns: boolean }
      get_children_with_progress: {
        Args: { p_parent_id: string }
        Returns: {
          avatar_url: string
          child_id: string
          daily_streak: number
          experience: number
          first_name: string
          level: number
          stars: number
        }[]
      }
      get_invite_by_code: {
        Args: { p_code: string }
        Returns: {
          child_first_name: string
          expires_at: string
          parent_id: string
        }[]
      }
      get_math_session_progress: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_safety_progress: { Args: Record<PropertyKey, never>; Returns: Json }
      has_parent_pin: { Args: Record<PropertyKey, never>; Returns: boolean }
      learned_count: { Args: { _subject: string }; Returns: number }
      link_parent_child: {
        Args: { p_child_id: string; p_parent_id: string }
        Returns: undefined
      }
      mark_learned: {
        Args: { _item: string; _subject: string }
        Returns: undefined
      }
      mark_learned_for: {
        Args: { _child_id: string; _item: string; _subject: string }
        Returns: undefined
      }
      open_parent_gift: { Args: { _gift_id: string }; Returns: boolean }
      process_lavatop_event: {
        Args: {
          p_contract_id: string
          p_event_at: string
          p_event_key: string
          p_event_type: string
          p_subscription?: Json
        }
        Returns: boolean
      }
      record_lavatop_subscription: {
        Args: {
          p_access_until: string
          p_buyer_email: string
          p_cancelled_at: string
          p_event_at: string
          p_parent_contract_id: string
          p_periodicity: string
          p_status: string
          p_user_id: string
        }
        Returns: undefined
      }
      record_paddle_customer: {
        Args: {
          p_customer_id: string
          p_email: string
          p_environment: string
          p_updated_at: string
          p_user_id?: string
        }
        Returns: undefined
      }
      record_paddle_subscription: {
        Args: { p_data: Json; p_environment: string; p_event_at: string }
        Returns: undefined
      }
      record_paddle_subscription_transaction: {
        Args: { p_data: Json; p_environment: string; p_event_at: string }
        Returns: undefined
      }
      redeem_child_invite: {
        Args: { p_child_id: string; p_code: string }
        Returns: undefined
      }
      safety_young_inspector_eligible: {
        Args: { p_user_id: string }
        Returns: boolean
      }
      send_parent_gift: {
        Args: {
          _child_id: string
          _item_ids: string[]
          _message: string
          _title: string
        }
        Returns: boolean
      }
      set_parent_pin: { Args: { p_hash: string }; Returns: undefined }
      start_math_session: {
        Args: { p_exercise_type: string; p_level: number }
        Returns: Json
      }
      start_safety_question: {
        Args: { p_block_id: string; p_question_id: string }
        Returns: Json
      }
      submit_math_answer: {
        Args: { p_answer: string; p_request_id: string; p_session_id: string }
        Returns: Json
      }
      submit_safety_answer: {
        Args: {
          p_option_index: number
          p_request_id: string
          p_session_id: string
        }
        Returns: Json
      }
      verify_parent_pin: { Args: { p_hash: string }; Returns: boolean }
    }
    Enums: {
      user_role: "parent" | "child"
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
      user_role: ["parent", "child"],
    },
  },
} as const
