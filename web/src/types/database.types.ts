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
          target_exam_code: string | null;
          specialty_interest: string | null;
          mbbs_year: number | null;
          duty_pattern: string | null;
          available_hours_per_week: number | null;
          resource_preference: string | null;
          created_at_ms: number;
          updated_at_ms: number;
        },
        {
          user_id: string;
          study_stage: string;
          target_exam_code?: string | null;
          specialty_interest?: string | null;
          mbbs_year?: number | null;
          duty_pattern?: string | null;
          available_hours_per_week?: number | null;
          resource_preference?: string | null;
          created_at_ms: number;
          updated_at_ms: number;
        },
        {
          study_stage?: string;
          target_exam_code?: string | null;
          specialty_interest?: string | null;
          mbbs_year?: number | null;
          duty_pattern?: string | null;
          available_hours_per_week?: number | null;
          resource_preference?: string | null;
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
      sources: TableDefinition<
        {
          id: string;
          slug: string;
          authority_name: string;
          domain: string;
          source_type: string;
          base_url: string;
          publication_status: string;
          reviewed_by: string | null;
          reviewed_at_ms: number | null;
          created_at_ms: number;
          updated_at_ms: number;
        },
        {
          id?: string;
          slug: string;
          authority_name: string;
          domain: string;
          source_type: string;
          base_url: string;
          publication_status?: string;
          reviewed_by?: string | null;
          reviewed_at_ms?: number | null;
          created_at_ms: number;
          updated_at_ms: number;
        },
        {
          authority_name?: string;
          publication_status?: string;
          reviewed_by?: string | null;
          reviewed_at_ms?: number | null;
          updated_at_ms?: number;
        }
      >;
      exams: TableDefinition<
        {
          id: string;
          code: string;
          title: string;
          category: string;
          level: string;
          summary: string;
          source_id: string;
          source_url: string;
          source_type: string;
          publication_status: string;
          version: string;
          effective_date: string | null;
          reviewed_by: string | null;
          reviewed_at_ms: number | null;
          created_at_ms: number;
          updated_at_ms: number;
        },
        {
          id?: string;
          code: string;
          title: string;
          category: string;
          level: string;
          summary: string;
          source_id: string;
          source_url: string;
          source_type: string;
          publication_status?: string;
          version: string;
          effective_date?: string | null;
          reviewed_by?: string | null;
          reviewed_at_ms?: number | null;
          created_at_ms: number;
          updated_at_ms: number;
        },
        {
          title?: string;
          summary?: string;
          publication_status?: string;
          version?: string;
          effective_date?: string | null;
          reviewed_by?: string | null;
          reviewed_at_ms?: number | null;
          updated_at_ms?: number;
        }
      >;
      curriculum_versions: TableDefinition<
        {
          id: string;
          exam_id: string;
          version_label: string;
          effective_intake: string | null;
          source_id: string;
          source_url: string;
          publication_status: string;
          reviewed_by: string | null;
          reviewed_at_ms: number | null;
          created_at_ms: number;
          updated_at_ms: number;
        },
        {
          id?: string;
          exam_id: string;
          version_label: string;
          effective_intake?: string | null;
          source_id: string;
          source_url: string;
          publication_status?: string;
          reviewed_by?: string | null;
          reviewed_at_ms?: number | null;
          created_at_ms: number;
          updated_at_ms: number;
        },
        {
          publication_status?: string;
          reviewed_by?: string | null;
          reviewed_at_ms?: number | null;
          updated_at_ms?: number;
        }
      >;
      topics: TableDefinition<
        {
          id: string;
          curriculum_version_id: string;
          parent_topic_id: string | null;
          topic_code: string;
          title: string;
          subject_name: string;
          paper: string | null;
          estimated_minutes: number | null;
          is_high_yield: boolean;
          source_type: string;
          publication_status: string;
          created_at_ms: number;
          updated_at_ms: number;
        },
        {
          id?: string;
          curriculum_version_id: string;
          parent_topic_id?: string | null;
          topic_code: string;
          title: string;
          subject_name: string;
          paper?: string | null;
          estimated_minutes?: number | null;
          is_high_yield?: boolean;
          source_type: string;
          publication_status?: string;
          created_at_ms: number;
          updated_at_ms: number;
        },
        {
          title?: string;
          estimated_minutes?: number | null;
          is_high_yield?: boolean;
          publication_status?: string;
          updated_at_ms?: number;
        }
      >;
      official_updates: TableDefinition<
        {
          id: string;
          exam_id: string | null;
          source_id: string;
          title: string;
          summary: string;
          official_url: string;
          published_date: string | null;
          publication_status: string;
          reviewed_by: string | null;
          reviewed_at_ms: number | null;
          created_at_ms: number;
        },
        {
          id?: string;
          exam_id?: string | null;
          source_id: string;
          title: string;
          summary: string;
          official_url: string;
          published_date?: string | null;
          publication_status?: string;
          reviewed_by?: string | null;
          reviewed_at_ms?: number | null;
          created_at_ms: number;
        },
        {
          publication_status?: string;
          reviewed_by?: string | null;
          reviewed_at_ms?: number | null;
        }
      >;
      publication_reviews: TableDefinition<
        {
          id: string;
          entity_type: string;
          entity_id: string;
          action: string;
          reviewer_name: string;
          notes: string | null;
          created_at_ms: number;
        },
        {
          id?: string;
          entity_type: string;
          entity_id: string;
          action: string;
          reviewer_name: string;
          notes?: string | null;
          created_at_ms: number;
        },
        Record<string, never>
      >;
      revision_items: TableDefinition<
        {
          id: string;
          owner_user_id: string;
          plan_id: string;
          source_session_id: string | null;
          title: string;
          reason: string;
          confidence_rating: number | null;
          status: string;
          due_date: string | null;
          created_at_ms: number;
          updated_at_ms: number;
        },
        {
          id?: string;
          owner_user_id: string;
          plan_id: string;
          source_session_id?: string | null;
          title: string;
          reason: string;
          confidence_rating?: number | null;
          status?: string;
          due_date?: string | null;
          created_at_ms: number;
          updated_at_ms: number;
        },
        {
          status?: string;
          confidence_rating?: number | null;
          due_date?: string | null;
          updated_at_ms?: number;
        }
      >;
      library_items: TableDefinition<
        {
          id: string;
          owner_user_id: string;
          plan_id: string | null;
          item_type: string;
          title: string;
          subject_name: string | null;
          content_text: string | null;
          resource_url: string | null;
          storage_path: string | null;
          file_name: string | null;
          mime_type: string | null;
          file_size_bytes: number | null;
          created_at_ms: number;
          updated_at_ms: number;
        },
        {
          id?: string;
          owner_user_id: string;
          plan_id?: string | null;
          item_type: string;
          title: string;
          subject_name?: string | null;
          content_text?: string | null;
          resource_url?: string | null;
          storage_path?: string | null;
          file_name?: string | null;
          mime_type?: string | null;
          file_size_bytes?: number | null;
          created_at_ms: number;
          updated_at_ms: number;
        },
        {
          title?: string;
          subject_name?: string | null;
          content_text?: string | null;
          resource_url?: string | null;
          storage_path?: string | null;
          file_name?: string | null;
          mime_type?: string | null;
          file_size_bytes?: number | null;
          updated_at_ms?: number;
        }
      >;
      sample_papers: TableDefinition<
        {
          id: string;
          exam_id: string | null;
          exam_code: string;
          title: string;
          paper_kind: string;
          source_type: string;
          source_url: string;
          year_label: string | null;
          publication_status: string;
          reviewed_by: string | null;
          reviewed_at_ms: number | null;
          created_at_ms: number;
        },
        {
          id?: string;
          exam_id?: string | null;
          exam_code: string;
          title: string;
          paper_kind: string;
          source_type: string;
          source_url: string;
          year_label?: string | null;
          publication_status?: string;
          reviewed_by?: string | null;
          reviewed_at_ms?: number | null;
          created_at_ms: number;
        },
        {
          publication_status?: string;
          reviewed_by?: string | null;
          reviewed_at_ms?: number | null;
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
