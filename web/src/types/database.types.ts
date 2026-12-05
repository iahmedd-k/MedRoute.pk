export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type TableDefinition<Row, Insert, Update> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      user_profiles: TableDefinition<
        {
          user_id: string;
          study_stage: string;
          created_at_ms: number;
          updated_at_ms: number;
        },
        {
          user_id: string;
          study_stage: string;
          created_at_ms: number;
          updated_at_ms: number;
        },
        {
          study_stage?: string;
          updated_at_ms?: number;
        }
      >;
      study_plans: TableDefinition<
        {
          id: string;
          owner_user_id: string;
          title: string;
          target_date: string | null;
          status: string;
          created_at_ms: number;
          updated_at_ms: number;
        },
        {
          id?: string;
          owner_user_id: string;
          title: string;
          target_date?: string | null;
          status: string;
          created_at_ms: number;
          updated_at_ms: number;
        },
        {
          title?: string;
          target_date?: string | null;
          status?: string;
          updated_at_ms?: number;
        }
      >;
      availability_blocks: TableDefinition<
        {
          id: string;
          plan_id: string;
          title: string;
          kind: string;
          starts_at_ms: number;
          ends_at_ms: number;
          created_at_ms: number;
        },
        {
          id?: string;
          plan_id: string;
          title: string;
          kind: string;
          starts_at_ms: number;
          ends_at_ms: number;
          created_at_ms: number;
        },
        {
          title?: string;
          kind?: string;
          starts_at_ms?: number;
          ends_at_ms?: number;
        }
      >;
      study_sessions: TableDefinition<
        {
          id: string;
          plan_id: string;
          title: string;
          status: string;
          scheduled_at_ms: number | null;
          planned_duration_minutes: number;
          completed_duration_minutes: number;
          created_at_ms: number;
          updated_at_ms: number;
        },
        {
          id?: string;
          plan_id: string;
          title: string;
          status: string;
          scheduled_at_ms?: number | null;
          planned_duration_minutes: number;
          completed_duration_minutes?: number;
          created_at_ms: number;
          updated_at_ms: number;
        },
        {
          title?: string;
          status?: string;
          scheduled_at_ms?: number | null;
          planned_duration_minutes?: number;
          completed_duration_minutes?: number;
          updated_at_ms?: number;
        }
      >;
    };
    Views: Record<string, never>;
    Functions: {
      complete_onboarding: {
        Args: {
          p_study_stage: string;
          p_plan_title: string;
          p_target_date: string | null;
        };
        Returns: Json;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
