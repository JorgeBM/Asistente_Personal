// GENERADO con `supabase gen types typescript` (proyecto asistente-personal). NO EDITAR A MANO.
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
  public: {
    Tables: {
      ai_suggestions: {
        Row: {
          auto_approved_by_rule_id: string | null
          confidence: number
          created_at: string
          created_task_id: string | null
          decided_at: string | null
          dismiss_reason: string | null
          email_message_id: string | null
          id: string
          model: string
          notes: string | null
          source_excerpt: string | null
          status: Database["public"]["Enums"]["suggestion_status"]
          suggested_due_at: string | null
          suggested_estimate_minutes: number | null
          suggested_priority: number | null
          suggested_project_id: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auto_approved_by_rule_id?: string | null
          confidence: number
          created_at?: string
          created_task_id?: string | null
          decided_at?: string | null
          dismiss_reason?: string | null
          email_message_id?: string | null
          id?: string
          model: string
          notes?: string | null
          source_excerpt?: string | null
          status?: Database["public"]["Enums"]["suggestion_status"]
          suggested_due_at?: string | null
          suggested_estimate_minutes?: number | null
          suggested_priority?: number | null
          suggested_project_id?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          auto_approved_by_rule_id?: string | null
          confidence?: number
          created_at?: string
          created_task_id?: string | null
          decided_at?: string | null
          dismiss_reason?: string | null
          email_message_id?: string | null
          id?: string
          model?: string
          notes?: string | null
          source_excerpt?: string | null
          status?: Database["public"]["Enums"]["suggestion_status"]
          suggested_due_at?: string | null
          suggested_estimate_minutes?: number | null
          suggested_priority?: number | null
          suggested_project_id?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_suggestions_created_task_id_fkey"
            columns: ["created_task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_suggestions_email_message_id_fkey"
            columns: ["email_message_id"]
            isOneToOne: false
            referencedRelation: "email_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_suggestions_rule_fk"
            columns: ["auto_approved_by_rule_id"]
            isOneToOne: false
            referencedRelation: "auto_approve_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_suggestions_suggested_project_id_fkey"
            columns: ["suggested_project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      auto_approve_rules: {
        Row: {
          account_id: string | null
          created_at: string
          id: string
          is_enabled: boolean
          min_confidence: number | null
          name: string
          plan_for: string
          sender_pattern: string | null
          target_project_id: string | null
          times_applied: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          created_at?: string
          id?: string
          is_enabled?: boolean
          min_confidence?: number | null
          name: string
          plan_for?: string
          sender_pattern?: string | null
          target_project_id?: string | null
          times_applied?: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          account_id?: string | null
          created_at?: string
          id?: string
          is_enabled?: boolean
          min_confidence?: number | null
          name?: string
          plan_for?: string
          sender_pattern?: string | null
          target_project_id?: string | null
          times_applied?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "auto_approve_rules_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "email_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "auto_approve_rules_target_project_id_fkey"
            columns: ["target_project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_sources: {
        Row: {
          account_id: string
          color: string
          counts_toward_load: boolean
          created_at: string
          id: string
          is_enabled: boolean
          last_synced_at: string | null
          name: string
          provider_calendar_id: string
          sync_cursor: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          color?: string
          counts_toward_load?: boolean
          created_at?: string
          id?: string
          is_enabled?: boolean
          last_synced_at?: string | null
          name: string
          provider_calendar_id: string
          sync_cursor?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          account_id?: string
          color?: string
          counts_toward_load?: boolean
          created_at?: string
          id?: string
          is_enabled?: boolean
          last_synced_at?: string | null
          name?: string
          provider_calendar_id?: string
          sync_cursor?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_sources_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "email_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      email_account_secrets: {
        Row: {
          access_token_expires_at: string | null
          account_id: string
          refresh_token_secret_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_token_expires_at?: string | null
          account_id: string
          refresh_token_secret_id: string
          updated_at?: string
        }
        Update: {
          access_token_expires_at?: string | null
          account_id?: string
          refresh_token_secret_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_account_secrets_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "email_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      email_accounts: {
        Row: {
          created_at: string
          display_name: string | null
          email_address: string
          id: string
          ignored_labels: string[]
          ignored_senders: string[]
          last_error: string | null
          last_synced_at: string | null
          provider: Database["public"]["Enums"]["mail_provider"]
          scopes: string[]
          status: Database["public"]["Enums"]["mail_account_status"]
          sync_cursor: string | null
          sync_lease_until: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          email_address: string
          id?: string
          ignored_labels?: string[]
          ignored_senders?: string[]
          last_error?: string | null
          last_synced_at?: string | null
          provider: Database["public"]["Enums"]["mail_provider"]
          scopes?: string[]
          status?: Database["public"]["Enums"]["mail_account_status"]
          sync_cursor?: string | null
          sync_lease_until?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          email_address?: string
          id?: string
          ignored_labels?: string[]
          ignored_senders?: string[]
          last_error?: string | null
          last_synced_at?: string | null
          provider?: Database["public"]["Enums"]["mail_provider"]
          scopes?: string[]
          status?: Database["public"]["Enums"]["mail_account_status"]
          sync_cursor?: string | null
          sync_lease_until?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      email_messages: {
        Row: {
          account_id: string
          ai_reviewed_at: string | null
          created_at: string
          from_address: string | null
          from_name: string | null
          id: string
          processed_at: string | null
          provider_message_id: string
          provider_thread_id: string | null
          received_at: string
          snippet: string | null
          subject: string | null
          user_id: string
          web_link: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          ai_reviewed_at?: string | null
          created_at?: string
          from_address?: string | null
          from_name?: string | null
          id?: string
          processed_at?: string | null
          provider_message_id: string
          provider_thread_id?: string | null
          received_at: string
          snippet?: string | null
          subject?: string | null
          user_id: string
          web_link?: string | null
        }
        Update: {
          account_id?: string
          ai_reviewed_at?: string | null
          created_at?: string
          from_address?: string | null
          from_name?: string | null
          id?: string
          processed_at?: string | null
          provider_message_id?: string
          provider_thread_id?: string | null
          received_at?: string
          snippet?: string | null
          subject?: string | null
          user_id?: string
          web_link?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_messages_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "email_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      milestones: {
        Row: {
          completed_at: string | null
          created_at: string
          deleted_at: string | null
          due_date: string
          goal_id: string | null
          id: string
          sort_key: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          deleted_at?: string | null
          due_date: string
          goal_id?: string | null
          id?: string
          sort_key?: string
          title: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          deleted_at?: string | null
          due_date?: string
          goal_id?: string | null
          id?: string
          sort_key?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "milestones_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "monthly_goals"
            referencedColumns: ["id"]
          },
        ]
      }
      monthly_goals: {
        Row: {
          created_at: string
          deleted_at: string | null
          description: string | null
          id: string
          month: string
          progress: number
          project_id: string | null
          sort_key: string
          status: Database["public"]["Enums"]["goal_status"]
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          id?: string
          month: string
          progress?: number
          project_id?: string | null
          sort_key?: string
          status?: Database["public"]["Enums"]["goal_status"]
          title: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          id?: string
          month?: string
          progress?: number
          project_id?: string | null
          sort_key?: string
          status?: Database["public"]["Enums"]["goal_status"]
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "monthly_goals_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      oauth_states: {
        Row: {
          created_at: string
          provider: Database["public"]["Enums"]["mail_provider"]
          redirect_to: string
          state: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          provider: Database["public"]["Enums"]["mail_provider"]
          redirect_to: string
          state: string
          user_id: string
        }
        Update: {
          created_at?: string
          provider?: Database["public"]["Enums"]["mail_provider"]
          redirect_to?: string
          state?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          daily_capacity_minutes: number
          display_name: string | null
          id: string
          locale: string
          theme: Database["public"]["Enums"]["theme_mode"]
          timezone: string
          updated_at: string
          week_starts_on: number
          workday_end: string
          workday_start: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          daily_capacity_minutes?: number
          display_name?: string | null
          id: string
          locale?: string
          theme?: Database["public"]["Enums"]["theme_mode"]
          timezone?: string
          updated_at?: string
          week_starts_on?: number
          workday_end?: string
          workday_start?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          daily_capacity_minutes?: number
          display_name?: string | null
          id?: string
          locale?: string
          theme?: Database["public"]["Enums"]["theme_mode"]
          timezone?: string
          updated_at?: string
          week_starts_on?: number
          workday_end?: string
          workday_start?: string
        }
        Relationships: []
      }
      projects: {
        Row: {
          archived_at: string | null
          color: string
          created_at: string
          deleted_at: string | null
          icon: string | null
          id: string
          name: string
          sort_key: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          color?: string
          created_at?: string
          deleted_at?: string | null
          icon?: string | null
          id?: string
          name: string
          sort_key?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          archived_at?: string | null
          color?: string
          created_at?: string
          deleted_at?: string | null
          icon?: string | null
          id?: string
          name?: string
          sort_key?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      tasks: {
        Row: {
          completed_at: string | null
          created_at: string
          deleted_at: string | null
          due_at: string | null
          email_message_id: string | null
          estimate_minutes: number | null
          goal_id: string | null
          id: string
          milestone_id: string | null
          notes: string | null
          occurrence_date: string | null
          parent_task_id: string | null
          planned_date: string | null
          priority: number
          project_id: string | null
          recurrence_rule: string | null
          recurrence_template_id: string | null
          sort_key: string
          source: Database["public"]["Enums"]["task_source"]
          status: Database["public"]["Enums"]["task_status"]
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          deleted_at?: string | null
          due_at?: string | null
          email_message_id?: string | null
          estimate_minutes?: number | null
          goal_id?: string | null
          id?: string
          milestone_id?: string | null
          notes?: string | null
          occurrence_date?: string | null
          parent_task_id?: string | null
          planned_date?: string | null
          priority?: number
          project_id?: string | null
          recurrence_rule?: string | null
          recurrence_template_id?: string | null
          sort_key?: string
          source?: Database["public"]["Enums"]["task_source"]
          status?: Database["public"]["Enums"]["task_status"]
          title: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          deleted_at?: string | null
          due_at?: string | null
          email_message_id?: string | null
          estimate_minutes?: number | null
          goal_id?: string | null
          id?: string
          milestone_id?: string | null
          notes?: string | null
          occurrence_date?: string | null
          parent_task_id?: string | null
          planned_date?: string | null
          priority?: number
          project_id?: string | null
          recurrence_rule?: string | null
          recurrence_template_id?: string | null
          sort_key?: string
          source?: Database["public"]["Enums"]["task_source"]
          status?: Database["public"]["Enums"]["task_status"]
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_email_message_id_fkey"
            columns: ["email_message_id"]
            isOneToOne: false
            referencedRelation: "email_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "monthly_goals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_milestone_id_fkey"
            columns: ["milestone_id"]
            isOneToOne: false
            referencedRelation: "milestones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_parent_task_id_fkey"
            columns: ["parent_task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_recurrence_template_id_fkey"
            columns: ["recurrence_template_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      time_blocks: {
        Row: {
          all_day: boolean
          calendar_source_id: string | null
          color: string | null
          created_at: string
          deleted_at: string | null
          ends_at: string
          external_id: string | null
          id: string
          location: string | null
          meeting_url: string | null
          source: Database["public"]["Enums"]["block_source"]
          starts_at: string
          task_id: string | null
          title: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          all_day?: boolean
          calendar_source_id?: string | null
          color?: string | null
          created_at?: string
          deleted_at?: string | null
          ends_at: string
          external_id?: string | null
          id?: string
          location?: string | null
          meeting_url?: string | null
          source?: Database["public"]["Enums"]["block_source"]
          starts_at: string
          task_id?: string | null
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          all_day?: boolean
          calendar_source_id?: string | null
          color?: string | null
          created_at?: string
          deleted_at?: string | null
          ends_at?: string
          external_id?: string | null
          id?: string
          location?: string | null
          meeting_url?: string | null
          source?: Database["public"]["Enums"]["block_source"]
          starts_at?: string
          task_id?: string | null
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "time_blocks_calendar_source_id_fkey"
            columns: ["calendar_source_id"]
            isOneToOne: false
            referencedRelation: "calendar_sources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_blocks_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      daily_load: {
        Row: {
          daily_capacity_minutes: number | null
          day: string | null
          load_level: number | null
          load_ratio: number | null
          planned_minutes: number | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      apply_auto_approve_rules: {
        Args: { p_suggestion_id: string }
        Returns: string
      }
      apply_plan_review: {
        Args: { p_email_message_id: string; p_tasks: Json }
        Returns: number
      }
      approve_ai_suggestion: {
        Args: {
          p_planned_date?: string
          p_sort_key?: string
          p_suggestion_id: string
          p_task_id?: string
        }
        Returns: {
          completed_at: string | null
          created_at: string
          deleted_at: string | null
          due_at: string | null
          email_message_id: string | null
          estimate_minutes: number | null
          goal_id: string | null
          id: string
          milestone_id: string | null
          notes: string | null
          occurrence_date: string | null
          parent_task_id: string | null
          planned_date: string | null
          priority: number
          project_id: string | null
          recurrence_rule: string | null
          recurrence_template_id: string | null
          sort_key: string
          source: Database["public"]["Enums"]["task_source"]
          status: Database["public"]["Enums"]["task_status"]
          title: string
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "tasks"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      claim_accounts_for_sync: {
        Args: { p_account_id?: string; p_limit?: number; p_user_id?: string }
        Returns: {
          created_at: string
          display_name: string | null
          email_address: string
          id: string
          ignored_labels: string[]
          ignored_senders: string[]
          last_error: string | null
          last_synced_at: string | null
          provider: Database["public"]["Enums"]["mail_provider"]
          scopes: string[]
          status: Database["public"]["Enums"]["mail_account_status"]
          sync_cursor: string | null
          sync_lease_until: string | null
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "email_accounts"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      delete_account_with_secret: {
        Args: { p_account_id: string }
        Returns: undefined
      }
      dismiss_ai_suggestion: {
        Args: { p_reason?: string; p_suggestion_id: string }
        Returns: undefined
      }
      get_account_refresh_token: {
        Args: { p_account_id: string }
        Returns: string
      }
      get_cron_secret: { Args: Record<PropertyKey, never>; Returns: string }
      plan_review_candidates: {
        Args: { p_hours?: number; p_limit?: number }
        Returns: {
          email_message_id: string
          from_address: string
          from_name: string
          gmail_message_id: string
          received_at: string
          subject: string
          timezone: string
        }[]
      }
      purge_non_actionable_emails: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      seed_demo_data: { Args: Record<PropertyKey, never>; Returns: undefined }
      set_account_refresh_token: {
        Args: { p_account_id: string; p_token: string }
        Returns: undefined
      }
      simulate_incoming_email: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      trigger_mail_sync: { Args: Record<PropertyKey, never>; Returns: number }
      undo_ai_suggestion_decision: {
        Args: { p_suggestion_id: string }
        Returns: undefined
      }
    }
    Enums: {
      block_source: "task" | "manual" | "external"
      goal_status: "active" | "achieved" | "dropped"
      mail_account_status: "active" | "needs_reauth" | "paused" | "revoked"
      mail_provider: "gmail" | "outlook"
      suggestion_status: "pending" | "approved" | "dismissed" | "expired"
      task_source: "manual" | "ai_inbox" | "command_bar"
      task_status: "todo" | "in_progress" | "done" | "cancelled"
      theme_mode: "dark" | "light" | "system"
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
      block_source: ["task", "manual", "external"],
      goal_status: ["active", "achieved", "dropped"],
      mail_account_status: ["active", "needs_reauth", "paused", "revoked"],
      mail_provider: ["gmail", "outlook"],
      suggestion_status: ["pending", "approved", "dismissed", "expired"],
      task_source: ["manual", "ai_inbox", "command_bar"],
      task_status: ["todo", "in_progress", "done", "cancelled"],
      theme_mode: ["dark", "light", "system"],
    },
  },
} as const
