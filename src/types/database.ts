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
      exercises: {
        Row: {
          created_at: string
          equipment: Database["public"]["Enums"]["equipment"]
          id: string
          muscle_group: Database["public"]["Enums"]["muscle_group"]
          name: string
          owner_id: string | null
          tracking_type: Database["public"]["Enums"]["tracking_type"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          equipment: Database["public"]["Enums"]["equipment"]
          id?: string
          muscle_group: Database["public"]["Enums"]["muscle_group"]
          name: string
          owner_id?: string | null
          tracking_type?: Database["public"]["Enums"]["tracking_type"]
        }
        Update: {
          created_at?: string
          equipment?: Database["public"]["Enums"]["equipment"]
          id?: string
          muscle_group?: Database["public"]["Enums"]["muscle_group"]
          name?: string
          owner_id?: string | null
          tracking_type?: Database["public"]["Enums"]["tracking_type"]
        }
        Relationships: []
      }
      profiles: {
        Row: {
          active_protocol_id: string | null
          created_at: string
          email: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          active_protocol_id?: string | null
          created_at?: string
          email: string
          id: string
          name: string
        }
        Update: {
          active_protocol_id?: string | null
          created_at?: string
          email?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_active_protocol_fk"
            columns: ["active_protocol_id"]
            isOneToOne: false
            referencedRelation: "protocols"
            referencedColumns: ["id"]
          },
        ]
      }
      protocols: {
        Row: {
          created_at: string
          created_by: string
          id: string
          name: string
          owner_id: string
          status: Database["public"]["Enums"]["protocol_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          id?: string
          name: string
          owner_id?: string
          status?: Database["public"]["Enums"]["protocol_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          name?: string
          owner_id?: string
          status?: Database["public"]["Enums"]["protocol_status"]
          updated_at?: string
        }
        Relationships: []
      }
      sessions: {
        Row: {
          ended_at: string | null
          id: string
          protocol_id: string | null
          snapshot: NonNullable<Json>
          started_at: string
          status: Database["public"]["Enums"]["session_status"]
          user_id: string
          workout_day_id: string | null
          workout_day_label: string
          workout_day_position: number
        }
        ComputedFields: never
        Insert: {
          ended_at?: string | null
          id?: string
          protocol_id?: string | null
          snapshot?: NonNullable<Json>
          started_at?: string
          status?: Database["public"]["Enums"]["session_status"]
          user_id?: string
          workout_day_id?: string | null
          workout_day_label: string
          workout_day_position: number
        }
        Update: {
          ended_at?: string | null
          id?: string
          protocol_id?: string | null
          snapshot?: NonNullable<Json>
          started_at?: string
          status?: Database["public"]["Enums"]["session_status"]
          user_id?: string
          workout_day_id?: string | null
          workout_day_label?: string
          workout_day_position?: number
        }
        Relationships: [
          {
            foreignKeyName: "sessions_protocol_id_fkey"
            columns: ["protocol_id"]
            isOneToOne: false
            referencedRelation: "protocols"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_workout_day_id_fkey"
            columns: ["workout_day_id"]
            isOneToOne: false
            referencedRelation: "workout_days"
            referencedColumns: ["id"]
          },
        ]
      }
      set_logs: {
        Row: {
          duration_seconds: number | null
          exercise_id: string
          id: string
          logged_at: string
          reps: number | null
          session_id: string
          set_number: number
          user_id: string
          weight: number | null
        }
        ComputedFields: never
        Insert: {
          duration_seconds?: number | null
          exercise_id: string
          id?: string
          logged_at?: string
          reps?: number | null
          session_id: string
          set_number: number
          user_id?: string
          weight?: number | null
        }
        Update: {
          duration_seconds?: number | null
          exercise_id?: string
          id?: string
          logged_at?: string
          reps?: number | null
          session_id?: string
          set_number?: number
          user_id?: string
          weight?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "set_logs_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "set_logs_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_days: {
        Row: {
          created_at: string
          id: string
          label: string
          name: string | null
          position: number
          protocol_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          label: string
          name?: string | null
          position: number
          protocol_id: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          name?: string | null
          position?: number
          protocol_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_days_protocol_id_fkey"
            columns: ["protocol_id"]
            isOneToOne: false
            referencedRelation: "protocols"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_items: {
        Row: {
          exercise_id: string
          id: string
          notes: string | null
          position: number
          rep_range: string
          rest_seconds: number | null
          sets: number
          workout_day_id: string
        }
        ComputedFields: never
        Insert: {
          exercise_id: string
          id?: string
          notes?: string | null
          position: number
          rep_range: string
          rest_seconds?: number | null
          sets: number
          workout_day_id: string
        }
        Update: {
          exercise_id?: string
          id?: string
          notes?: string | null
          position?: number
          rep_range?: string
          rest_seconds?: number | null
          sets?: number
          workout_day_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_items_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_items_workout_day_id_fkey"
            columns: ["workout_day_id"]
            isOneToOne: false
            referencedRelation: "workout_days"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      finish_session: {
        Args: { p_auto?: boolean; p_session_id: string }
        Returns: {
          ended_at: string | null
          id: string
          protocol_id: string | null
          snapshot: NonNullable<Json>
          started_at: string
          status: Database["public"]["Enums"]["session_status"]
          user_id: string
          workout_day_id: string | null
          workout_day_label: string
          workout_day_position: number
        }
        SetofOptions: {
          from: "*"
          to: "sessions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      get_last_performance: {
        Args: { p_exclude_session?: string; p_exercise_ids: string[] }
        Returns: {
          duration_seconds: number
          ended_at: string
          exercise_id: string
          reps: number
          session_id: string
          set_number: number
          weight: number
        }[]
      }
      get_next_workout_day: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          id: string
          label: string
          name: string | null
          position: number
          protocol_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "workout_days"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_user_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      reorder_workout_days: {
        Args: { p_day_ids: string[]; p_protocol_id: string }
        Returns: undefined
      }
      reorder_workout_items: {
        Args: { p_day_id: string; p_item_ids: string[] }
        Returns: undefined
      }
      start_session: {
        Args: { p_workout_day_id: string }
        Returns: {
          ended_at: string | null
          id: string
          protocol_id: string | null
          snapshot: NonNullable<Json>
          started_at: string
          status: Database["public"]["Enums"]["session_status"]
          user_id: string
          workout_day_id: string | null
          workout_day_label: string
          workout_day_position: number
        }
        SetofOptions: {
          from: "*"
          to: "sessions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      equipment:
        | "barra"
        | "halteres"
        | "maquina"
        | "cabos"
        | "peso_corporal"
        | "kettlebell"
      muscle_group: "peito" | "costas" | "pernas" | "ombros" | "bracos" | "core"
      protocol_status: "ativo" | "arquivado"
      session_status: "em_andamento" | "concluida" | "abandonada"
      tracking_type: "carga_reps" | "reps" | "tempo"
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
    Enums: {
      equipment: [
        "barra",
        "halteres",
        "maquina",
        "cabos",
        "peso_corporal",
        "kettlebell",
      ],
      muscle_group: ["peito", "costas", "pernas", "ombros", "bracos", "core"],
      protocol_status: ["ativo", "arquivado"],
      session_status: ["em_andamento", "concluida", "abandonada"],
      tracking_type: ["carga_reps", "reps", "tempo"],
    },
  },
} as const
