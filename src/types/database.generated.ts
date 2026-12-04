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
    PostgrestVersion: "17.1"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      assets: {
        Row: {
          checksum: string | null
          created_at: string
          duration_seconds: number | null
          id: string
          mimetype: string | null
          public_url: string | null
          size_bytes: number | null
          storage_key: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          checksum?: string | null
          created_at?: string
          duration_seconds?: number | null
          id?: string
          mimetype?: string | null
          public_url?: string | null
          size_bytes?: number | null
          storage_key: string
          type: string
          user_id: string
        }
        Update: {
          checksum?: string | null
          created_at?: string
          duration_seconds?: number | null
          id?: string
          mimetype?: string | null
          public_url?: string | null
          size_bytes?: number | null
          storage_key?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      characters: {
        Row: {
          age: number | null
          appearance: string | null
          clothing: string | null
          consistency_thumbs_up: number
          consistency_total: number
          created_at: string
          gender: string | null
          id: string
          locked: boolean
          name: string
          personality: string | null
          reference_asset_ids: string[]
          updated_at: string
          user_id: string
          voice_id: string | null
          voice_settings: Json | null
        }
        ComputedFields: never
        Insert: {
          age?: number | null
          appearance?: string | null
          clothing?: string | null
          consistency_thumbs_up?: number
          consistency_total?: number
          created_at?: string
          gender?: string | null
          id?: string
          locked?: boolean
          name: string
          personality?: string | null
          reference_asset_ids?: string[]
          updated_at?: string
          user_id: string
          voice_id?: string | null
          voice_settings?: Json | null
        }
        Update: {
          age?: number | null
          appearance?: string | null
          clothing?: string | null
          consistency_thumbs_up?: number
          consistency_total?: number
          created_at?: string
          gender?: string | null
          id?: string
          locked?: boolean
          name?: string
          personality?: string | null
          reference_asset_ids?: string[]
          updated_at?: string
          user_id?: string
          voice_id?: string | null
          voice_settings?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "characters_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_ledger: {
        Row: {
          created_at: string
          delta: number
          id: string
          project_id: string | null
          provider_cost: number | null
          reason: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delta: number
          id?: string
          project_id?: string | null
          provider_cost?: number | null
          reason: string
          user_id: string
        }
        Update: {
          created_at?: string
          delta?: number
          id?: string
          project_id?: string | null
          provider_cost?: number | null
          reason?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_ledger_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_ledger_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      exports: {
        Row: {
          completed_at: string | null
          created_at: string
          format: string
          id: string
          output_asset_id: string | null
          project_id: string
          resolution: string
          status: string
          timeline_version: number | null
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          format?: string
          id?: string
          output_asset_id?: string | null
          project_id: string
          resolution: string
          status?: string
          timeline_version?: number | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          format?: string
          id?: string
          output_asset_id?: string | null
          project_id?: string
          resolution?: string
          status?: string
          timeline_version?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "exports_output_asset_id_fkey"
            columns: ["output_asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exports_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      job_runs: {
        Row: {
          finished_at: string | null
          id: string
          kind: string
          project_id: string
          started_at: string
          status: string
          workflow_run_id: string
        }
        ComputedFields: never
        Insert: {
          finished_at?: string | null
          id?: string
          kind: string
          project_id: string
          started_at?: string
          status?: string
          workflow_run_id: string
        }
        Update: {
          finished_at?: string | null
          id?: string
          kind?: string
          project_id?: string
          started_at?: string
          status?: string
          workflow_run_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_runs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      locations: {
        Row: {
          description: string | null
          id: string
          name: string
          project_id: string
          reference_asset_id: string | null
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          id?: string
          name: string
          project_id: string
          reference_asset_id?: string | null
        }
        Update: {
          description?: string | null
          id?: string
          name?: string
          project_id?: string
          reference_asset_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "locations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locations_reference_asset_id_fkey"
            columns: ["reference_asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          aspect_ratio: string
          created_at: string
          current_step: string
          id: string
          name: string
          status: string
          style_bible: Json | null
          target_duration_seconds: number
          thumbnail_url: string | null
          type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          aspect_ratio?: string
          created_at?: string
          current_step?: string
          id?: string
          name: string
          status?: string
          style_bible?: Json | null
          target_duration_seconds?: number
          thumbnail_url?: string | null
          type?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          aspect_ratio?: string
          created_at?: string
          current_step?: string
          id?: string
          name?: string
          status?: string
          style_bible?: Json | null
          target_duration_seconds?: number
          thumbnail_url?: string | null
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_calls: {
        Row: {
          charge: number | null
          created_at: string
          endpoint: string
          id: string
          job_run_id: string | null
          latency_ms: number | null
          outcome: string
          provider: string
          request_id: string | null
          take_id: string | null
        }
        ComputedFields: never
        Insert: {
          charge?: number | null
          created_at?: string
          endpoint: string
          id?: string
          job_run_id?: string | null
          latency_ms?: number | null
          outcome: string
          provider: string
          request_id?: string | null
          take_id?: string | null
        }
        Update: {
          charge?: number | null
          created_at?: string
          endpoint?: string
          id?: string
          job_run_id?: string | null
          latency_ms?: number | null
          outcome?: string
          provider?: string
          request_id?: string | null
          take_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "provider_calls_job_run_id_fkey"
            columns: ["job_run_id"]
            isOneToOne: false
            referencedRelation: "job_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "provider_calls_take_id_fkey"
            columns: ["take_id"]
            isOneToOne: false
            referencedRelation: "takes"
            referencedColumns: ["id"]
          },
        ]
      }
      scenes: {
        Row: {
          action: string | null
          ai_prompt: string | null
          camera: string | null
          character_ids: string[]
          created_at: string
          dialogue: string | null
          duration_seconds: number
          id: string
          location_id: string | null
          location_name: string | null
          mood: string | null
          position: number
          project_id: string
          selected_take_id: string | null
          status: string
          updated_at: string
          visual_prompt: string | null
        }
        ComputedFields: never
        Insert: {
          action?: string | null
          ai_prompt?: string | null
          camera?: string | null
          character_ids?: string[]
          created_at?: string
          dialogue?: string | null
          duration_seconds?: number
          id?: string
          location_id?: string | null
          location_name?: string | null
          mood?: string | null
          position: number
          project_id: string
          selected_take_id?: string | null
          status?: string
          updated_at?: string
          visual_prompt?: string | null
        }
        Update: {
          action?: string | null
          ai_prompt?: string | null
          camera?: string | null
          character_ids?: string[]
          created_at?: string
          dialogue?: string | null
          duration_seconds?: number
          id?: string
          location_id?: string | null
          location_name?: string | null
          mood?: string | null
          position?: number
          project_id?: string
          selected_take_id?: string | null
          status?: string
          updated_at?: string
          visual_prompt?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_scenes_selected_take"
            columns: ["selected_take_id"]
            isOneToOne: false
            referencedRelation: "takes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scenes_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scenes_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      scripts: {
        Row: {
          created_at: string
          id: string
          project_id: string
          script_text: string | null
          story_json: Json | null
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          project_id: string
          script_text?: string | null
          story_json?: Json | null
          version?: number
        }
        Update: {
          created_at?: string
          id?: string
          project_id?: string
          script_text?: string | null
          story_json?: Json | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "scripts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      subtitles: {
        Row: {
          created_at: string
          cues: NonNullable<Json>
          id: string
          project_id: string
          style_preset: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cues: NonNullable<Json>
          id?: string
          project_id: string
          style_preset?: string
        }
        Update: {
          created_at?: string
          cues?: NonNullable<Json>
          id?: string
          project_id?: string
          style_preset?: string
        }
        Relationships: [
          {
            foreignKeyName: "subtitles_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      takes: {
        Row: {
          attempt_number: number
          billed_cost: number | null
          completed_at: string | null
          created_at: string
          error_class: string | null
          error_message: string | null
          id: string
          input_asset_ids: string[]
          model_id: string
          model_version: string | null
          output_asset_id: string | null
          parameters: Json | null
          provider: string
          provider_job_id: string | null
          scene_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          attempt_number?: number
          billed_cost?: number | null
          completed_at?: string | null
          created_at?: string
          error_class?: string | null
          error_message?: string | null
          id?: string
          input_asset_ids?: string[]
          model_id: string
          model_version?: string | null
          output_asset_id?: string | null
          parameters?: Json | null
          provider: string
          provider_job_id?: string | null
          scene_id: string
          status?: string
        }
        Update: {
          attempt_number?: number
          billed_cost?: number | null
          completed_at?: string | null
          created_at?: string
          error_class?: string | null
          error_message?: string | null
          id?: string
          input_asset_ids?: string[]
          model_id?: string
          model_version?: string | null
          output_asset_id?: string | null
          parameters?: Json | null
          provider?: string
          provider_job_id?: string | null
          scene_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "takes_output_asset_id_fkey"
            columns: ["output_asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "takes_scene_id_fkey"
            columns: ["scene_id"]
            isOneToOne: false
            referencedRelation: "scenes"
            referencedColumns: ["id"]
          },
        ]
      }
      timelines: {
        Row: {
          created_at: string
          edit_decision_list: NonNullable<Json>
          id: string
          project_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          edit_decision_list: NonNullable<Json>
          id?: string
          project_id: string
          version?: number
        }
        Update: {
          created_at?: string
          edit_decision_list?: NonNullable<Json>
          id?: string
          project_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "timelines_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          country: string | null
          created_at: string
          credit_balance: number
          email: string
          email_verified: boolean
          id: string
          plan: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          country?: string | null
          created_at?: string
          credit_balance?: number
          email: string
          email_verified?: boolean
          id?: string
          plan?: string
          updated_at?: string
        }
        Update: {
          country?: string | null
          created_at?: string
          credit_balance?: number
          email?: string
          email_verified?: boolean
          id?: string
          plan?: string
          updated_at?: string
        }
        Relationships: []
      }
      voice_lines: {
        Row: {
          audio_asset_id: string | null
          character_id: string | null
          end_time_seconds: number | null
          id: string
          scene_id: string
          start_time_seconds: number | null
          text: string
          voice_settings: Json | null
        }
        ComputedFields: never
        Insert: {
          audio_asset_id?: string | null
          character_id?: string | null
          end_time_seconds?: number | null
          id?: string
          scene_id: string
          start_time_seconds?: number | null
          text: string
          voice_settings?: Json | null
        }
        Update: {
          audio_asset_id?: string | null
          character_id?: string | null
          end_time_seconds?: number | null
          id?: string
          scene_id?: string
          start_time_seconds?: number | null
          text?: string
          voice_settings?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "voice_lines_audio_asset_id_fkey"
            columns: ["audio_asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voice_lines_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voice_lines_scene_id_fkey"
            columns: ["scene_id"]
            isOneToOne: false
            referencedRelation: "scenes"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
