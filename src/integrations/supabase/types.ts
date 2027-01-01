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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      academic_archive: {
        Row: {kind: string; item: string; label: string; previous_status: string | null; archived_at: string}
        Insert: never
        Update: never
        Relationships: []
      }
      attendance: {
        Row: {
          revision: string
          check_in_time: string
          created_at: string
          id: string
          note: string | null
          recorded_by: string | null
          schedule_entry_id: string | null
          status: string
          student_id: string
          updated_at: string
        }
        Insert: {
          check_in_time?: string
          created_at?: string
          id?: string
          note?: string | null
          recorded_by?: string | null
          schedule_entry_id?: string | null
          status?: string
          student_id: string
          updated_at?: string
        }
        Update: {
          check_in_time?: string
          created_at?: string
          id?: string
          note?: string | null
          recorded_by?: string | null
          schedule_entry_id?: string | null
          status?: string
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_schedule_entry_id_fkey"
            columns: ["schedule_entry_id"]
            isOneToOne: false
            referencedRelation: "schedule_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      departments: {
        Row: {
          code: string
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          must_change_password: boolean
          phone: string | null
          position: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          must_change_password?: boolean
          phone?: string | null
          position?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          must_change_password?: boolean
          phone?: string | null
          position?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      programs: {
        Row: {
          careers_en: string[]
          careers_th: string[]
          created_at: string
          description_en: string | null
          description_th: string | null
          display_order: number
          icon: string
          id: string
          is_published: boolean
          levels: string[]
          name_en: string | null
          name_th: string
          skills_en: string[]
          skills_th: string[]
          slug: string
          tagline_en: string | null
          tagline_th: string | null
          theme: string
          updated_at: string
        }
        Insert: {
          careers_en?: string[]
          careers_th?: string[]
          created_at?: string
          description_en?: string | null
          description_th?: string | null
          display_order?: number
          icon?: string
          id?: string
          is_published?: boolean
          levels?: string[]
          name_en?: string | null
          name_th: string
          skills_en?: string[]
          skills_th?: string[]
          slug: string
          tagline_en?: string | null
          tagline_th?: string | null
          theme?: string
          updated_at?: string
        }
        Update: {
          careers_en?: string[]
          careers_th?: string[]
          created_at?: string
          description_en?: string | null
          description_th?: string | null
          display_order?: number
          icon?: string
          id?: string
          is_published?: boolean
          levels?: string[]
          name_en?: string | null
          name_th?: string
          skills_en?: string[]
          skills_th?: string[]
          slug?: string
          tagline_en?: string | null
          tagline_th?: string | null
          theme?: string
          updated_at?: string
        }
        Relationships: []
      }
      rooms: {
        Row: {
          building: string | null
          capacity: number | null
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          building?: string | null
          capacity?: number | null
          created_at?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          building?: string | null
          capacity?: number | null
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      schedule_entries: {
        Row: {
          term_key?: number
          created_at: string
          day_of_week: string
          year: number
          department_id: string
          id: string
          period_span: number
          period_start: number
          room_id: string | null
          room_name: string | null
          subject_id: string | null
          subject_name: string | null
          teacher_id: string | null
          teacher_name: string | null
          updated_at: string
        }
        Insert: {
          term_key?: number
          created_at?: string
          day_of_week: string
          year?: number
          department_id: string
          id?: string
          period_span?: number
          period_start: number
          room_id?: string | null
          room_name?: string | null
          subject_id?: string | null
          subject_name?: string | null
          teacher_id?: string | null
          teacher_name?: string | null
          updated_at?: string
        }
        Update: {
          term_key?: number
          created_at?: string
          day_of_week?: string
          year?: number
          department_id?: string
          id?: string
          period_span?: number
          period_start?: number
          room_id?: string | null
          room_name?: string | null
          subject_id?: string | null
          subject_name?: string | null
          teacher_id?: string | null
          teacher_name?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedule_entries_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_entries_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_entries_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_entries_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      students: {
        Row: {
          address: string | null
          avatar_url: string | null
          birth_date: string | null
          created_at: string
          department_id: string | null
          education_level: string | null
          email: string | null
          enrollment_date: string | null
          first_name: string
          gpa: number | null
          id: string
          last_name: string
          phone: string | null
          status: string
          student_id: string
          updated_at: string
          year: number
        }
        Insert: {
          address?: string | null
          avatar_url?: string | null
          birth_date?: string | null
          created_at?: string
          department_id?: string | null
          education_level?: string | null
          email?: string | null
          enrollment_date?: string | null
          first_name: string
          gpa?: number | null
          id?: string
          last_name: string
          phone?: string | null
          status?: string
          student_id: string
          updated_at?: string
          year?: number
        }
        Update: {
          address?: string | null
          avatar_url?: string | null
          birth_date?: string | null
          created_at?: string
          department_id?: string | null
          education_level?: string | null
          email?: string | null
          enrollment_date?: string | null
          first_name?: string
          gpa?: number | null
          id?: string
          last_name?: string
          phone?: string | null
          status?: string
          student_id?: string
          updated_at?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "students_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      subjects: {
        Row: {
          category: string
          code: string
          created_at: string
          credits: number
          department_id: string | null
          id: string
          name: string
          teacher_name: string | null
          updated_at: string
          year: number | null
        }
        Insert: {
          category?: string
          code: string
          created_at?: string
          credits?: number
          department_id?: string | null
          id?: string
          name: string
          teacher_name?: string | null
          updated_at?: string
          year?: number | null
        }
        Update: {
          category?: string
          code?: string
          created_at?: string
          credits?: number
          department_id?: string | null
          id?: string
          name?: string
          teacher_name?: string | null
          updated_at?: string
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "subjects_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      teachers: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          department_id: string | null
          display_order: number | null
          education: string | null
          email: string | null
          employee_code: string | null
          id: string
          is_active: boolean | null
          name: string
          phone: string | null
          position: string | null
          specialization: string | null
          status: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          department_id?: string | null
          display_order?: number | null
          education?: string | null
          email?: string | null
          employee_code?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          phone?: string | null
          position?: string | null
          specialization?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          department_id?: string | null
          display_order?: number | null
          education?: string | null
          email?: string | null
          employee_code?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          phone?: string | null
          position?: string | null
          specialization?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "teachers_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      academic_calendar: {
        Row: {
          academic_year: number
          category: string
          color: string | null
          created_at: string
          date_display: string
          description: string | null
          display_order: number
          end_date: string | null
          id: string
          is_published: boolean
          semester: string
          start_date: string | null
          title: string
          updated_at: string
        }
        Insert: {
          academic_year?: number
          category?: string
          color?: string | null
          created_at?: string
          date_display: string
          description?: string | null
          display_order?: number
          end_date?: string | null
          id?: string
          is_published?: boolean
          semester?: string
          start_date?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          academic_year?: number
          category?: string
          color?: string | null
          created_at?: string
          date_display?: string
          description?: string | null
          display_order?: number
          end_date?: string | null
          id?: string
          is_published?: boolean
          semester?: string
          start_date?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      grades: {
        Row: {
          revision: string
          academic_year: number
          analysis: number | null
          conduct: number | null
          created_at: string
          credits: number | null
          grade_letter: string | null
          grade_point: number | null
          id: string
          max_score: number
          score: number | null
          semester: number
          student_id: string
          subject_id: string
          updated_at: string
        }
        Insert: {
          academic_year: number
          analysis?: number | null
          conduct?: number | null
          created_at?: string
          credits?: number | null
          grade_letter?: string | null
          grade_point?: number | null
          id?: string
          max_score?: number
          score?: number | null
          semester: number
          student_id: string
          subject_id: string
          updated_at?: string
        }
        Update: {
          academic_year?: number
          analysis?: number | null
          conduct?: number | null
          created_at?: string
          credits?: number | null
          grade_letter?: string | null
          grade_point?: number | null
          id?: string
          max_score?: number
          score?: number | null
          semester?: number
          student_id?: string
          subject_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "grades_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grades_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      hero_slides: {
        Row: {
          button_label_en: string | null
          button_label_th: string | null
          button_url: string | null
          created_at: string
          display_order: number
          duration_ms: number
          id: string
          is_published: boolean
          media_url: string
          subtitle_en: string | null
          subtitle_th: string | null
          title_en: string | null
          title_th: string | null
          transition: string
          updated_at: string
        }
        Insert: {
          button_label_en?: string | null
          button_label_th?: string | null
          button_url?: string | null
          created_at?: string
          display_order?: number
          duration_ms?: number
          id?: string
          is_published?: boolean
          media_url: string
          subtitle_en?: string | null
          subtitle_th?: string | null
          title_en?: string | null
          title_th?: string | null
          transition?: string
          updated_at?: string
        }
        Update: {
          button_label_en?: string | null
          button_label_th?: string | null
          button_url?: string | null
          created_at?: string
          display_order?: number
          duration_ms?: number
          id?: string
          is_published?: boolean
          media_url?: string
          subtitle_en?: string | null
          subtitle_th?: string | null
          title_en?: string | null
          title_th?: string | null
          transition?: string
          updated_at?: string
        }
        Relationships: []
      }
      news: {
        Row: {
          author_id: string | null
          category: string | null
          content: string
          created_at: string
          facebook_embed: string | null
          facebook_post_id: string | null
          facebook_post_url: string | null
          id: string
          image_url: string | null
          is_published: boolean
          source: string
          title: string
          updated_at: string
        }
        Insert: {
          author_id?: string | null
          category?: string | null
          content: string
          created_at?: string
          facebook_embed?: string | null
          facebook_post_id?: string | null
          facebook_post_url?: string | null
          id?: string
          image_url?: string | null
          is_published?: boolean
          source?: string
          title: string
          updated_at?: string
        }
        Update: {
          author_id?: string | null
          category?: string | null
          content?: string
          created_at?: string
          facebook_embed?: string | null
          facebook_post_id?: string | null
          facebook_post_url?: string | null
          id?: string
          image_url?: string | null
          is_published?: boolean
          source?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "news_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_assignments: {
        Row: { role_id: string; level: string; duties: string[] }
        Insert: never
        Update: never
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      applications: {
        Row: {
          id: string
          created_at: string
          status: string
          course: string
          education_level: string | null
          prefix: string
          first_name: string
          last_name: string
          id_card: string
          birth_date: string
          phone: string
          email: string | null
          line_id: string | null
          facebook: string | null
          address: string
          parent_name: string
          parent_relation: string
          parent_phone: string
          parent_occupation: string | null
          chronic_disease: string | null
          allergies: string | null
          previous_school: string
          gpa: number
          graduation_year: string
          photo_url: string | null
          id_card_file_url: string | null
          house_reg_file_url: string | null
          transcript_file_url: string | null
          medical_cert_file_url: string | null
          parent_id_file_url: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          status?: string
          course: string
          education_level?: string | null
          prefix: string
          first_name: string
          last_name: string
          id_card: string
          birth_date: string
          phone: string
          email?: string | null
          line_id?: string | null
          facebook?: string | null
          address: string
          parent_name: string
          parent_relation: string
          parent_phone: string
          parent_occupation?: string | null
          chronic_disease?: string | null
          allergies?: string | null
          previous_school: string
          gpa: number
          graduation_year: string
          photo_url?: string | null
          id_card_file_url?: string | null
          house_reg_file_url?: string | null
          transcript_file_url?: string | null
          medical_cert_file_url?: string | null
          parent_id_file_url?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          status?: string
          course?: string
          education_level?: string | null
          prefix?: string
          first_name?: string
          last_name?: string
          id_card?: string
          birth_date?: string
          phone?: string
          email?: string | null
          line_id?: string | null
          facebook?: string | null
          address?: string
          parent_name?: string
          parent_relation?: string
          parent_phone?: string
          parent_occupation?: string | null
          chronic_disease?: string | null
          allergies?: string | null
          previous_school?: string
          gpa?: number
          graduation_year?: string
          photo_url?: string | null
          id_card_file_url?: string | null
          house_reg_file_url?: string | null
          transcript_file_url?: string | null
          medical_cert_file_url?: string | null
          parent_id_file_url?: string | null
        }
        Relationships: []
      }
      application_trash: {
        Row: {
          id: string
          application_id: string
          data: Json
          deleted_at: string
          deleted_by: string | null
          deletion_reason: string | null
        }
        Insert: {
          id?: string
          application_id: string
          data: Json
          deleted_at?: string
          deleted_by?: string | null
          deletion_reason?: string | null
        }
        Update: {
          id?: string
          application_id?: string
          data?: Json
          deleted_at?: string
          deleted_by?: string | null
          deletion_reason?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          id: string
          user_id: string
          title: string
          message: string
          type: string
          link: string | null
          read: boolean
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          message: string
          type?: string
          link?: string | null
          read?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          message?: string
          type?: string
          link?: string | null
          read?: boolean
          created_at?: string
        }
        Relationships: []
      }
      documents: {
        Row: {
          id: string
          title_th: string
          title_en: string
          category: string
          format: string
          size: string
          updated_date: string
          desc_th: string
          desc_en: string
          content_th: string[]
          file_url: string | null
          file_name: string | null
          file_type: string | null
          is_published: boolean
          uploaded_by: string | null
          download_count: number
          is_custom: boolean
          display_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          title_th: string
          title_en?: string
          category?: string
          format?: string
          size?: string
          updated_date?: string
          desc_th?: string
          desc_en?: string
          content_th?: string[]
          file_url?: string | null
          file_name?: string | null
          file_type?: string | null
          is_published?: boolean
          uploaded_by?: string | null
          download_count?: number
          is_custom?: boolean
          display_order?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          title_th?: string
          title_en?: string
          category?: string
          format?: string
          size?: string
          updated_date?: string
          desc_th?: string
          desc_en?: string
          content_th?: string[]
          file_url?: string | null
          file_name?: string | null
          file_type?: string | null
          is_published?: boolean
          uploaded_by?: string | null
          download_count?: number
          is_custom?: boolean
          display_order?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      document_downloads: {
        Row: {
          id: string
          document_id: string
          document_title: string
          format: string
          download_type: string
          user_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          document_id: string
          document_title?: string
          format?: string
          download_type?: string
          user_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          document_id?: string
          document_title?: string
          format?: string
          download_type?: string
          user_id?: string | null
          created_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      my_password_changes: { Args: { _token?: string }; Returns: { changed_at: string }[] }
      edit_attendance: {Args: {p_id: string; p_entry: string; p_revision: string; p_status: string | null}; Returns: undefined}
      save_grade_changes: {Args: {p_student: string; p_year: number; p_term: number; p_changes: Json}; Returns: undefined}
      academic_history: {
        Args: {p_kind: string; p_student: string; p_scope: string; p_year?: number; p_term?: number; p_month?: string; p_before?: number}
        Returns: {event_id: number; changed_at: string; editor: string; operation: string; class_day: string | null; previous_value: Json; next_value: Json}[]
      }
      academic_impact: {Args: {k: string; target: string}; Returns: {grades: number; attendance: number; scheduled: boolean}}
      archive_academic: {Args: {k: string; target: string; restore: boolean}; Returns: undefined}
      active_schedule_term: {Args: Record<never, never>; Returns: number}
      switch_schedule_term: {Args: {expected: number; target: number; preview_version: string}; Returns: undefined}
      mark_unchecked_present: {Args: {entry_id: string; pupils: string[]; at_time: string}; Returns: number}
      staff_portal_access: {
        Args: Record<never, never>
        Returns: {user_id: string; role: string; level: string; duties: string[]}
      }
      staff_set_assignment: {
        Args: {role_id: string; new_level: string; new_duties: string[]}
        Returns: undefined
      }
      staff_class_roster: {
        Args: Record<never, never>
        Returns: {id: string; student_id: string; first_name: string; last_name: string; department_id: string; year: number; status: string; gpa: number}[]
      }
      staff_restore_schedule: {
        Args: {dept: string; entries: Json}
        Returns: Database["public"]["Tables"]["schedule_entries"]["Row"][]
      }
      staff_schedule: {
        Args: Record<never, never>
        Returns: Database["public"]["Tables"]["schedule_entries"]["Row"][]
      }
      student_results: {
        Args: {_token: string}
        Returns: Json
      }
      student_login: {
        Args: { _identifier: string; _password: string }
        Returns: Json
      }
      student_profile: {
        Args: { _token: string }
        Returns: Json
      }
      student_update_profile: {
        Args: { _token: string; _patch: Json }
        Returns: Json
      }
      student_change_password: {
        Args: { _token: string; _old_password: string; _new_password: string }
        Returns: Json
      }
      issue_student_recovery: {
        Args: { _student_id: string; _email: string; _target_id?: string }
        Returns: Json
      }
      redeem_student_recovery: {
        Args: { _code: string; _new_password: string }
        Returns: boolean
      }
      student_logout: {
        Args: { _token: string }
        Returns: undefined
      }
      admin_set_student_password: {
        Args: { _student_db_id: string; _new_password: string }
        Returns: Json
      }
      personnel_directory: { Args: Record<never, never>; Returns: Json }
      teacher_account_history: { Args: { page_no?: number }; Returns: Json }
      roster_check: { Args: { kind: string; entries: Json }; Returns: Json }
      import_students: { Args: { entries: Json }; Returns: Json }
      student_access_history: { Args: { target: string | null; page_no: number }; Returns: Json }
      term_readiness: { Args: { target: number }; Returns: Json }
      edit_term_draft: { Args: { target: number; entry: Json; remove_id?: string }; Returns: undefined }
      admin_issue_student_session: {
        Args: { _student_db_id: string; _reason: string }
        Returns: Json
      }
      admin_student_credential_status: {
        Args: { _student_db_id: string }
        Returns: Json
      }
      check_application_status: {
        Args: { _id_card: string }
        Returns: Json
      }
      submit_application: {
        Args: { _payload: Json }
        Returns: Json
      }
      public_identifier_role: {
        Args: { _identifier: string }
        Returns: string | null
      }
      public_college_stats: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      notify_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _title: string
          _message: string
          _type?: string
          _link?: string | null
        }
        Returns: number
      }
      register_document_download: {
        Args: {
          _document_id: string
          _download_type?: string
          _document_title?: string
          _document_format?: string
        }
        Returns: undefined
      }
      get_user_role: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "teacher" | "student"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
    DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
  : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
  : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
  : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
  : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
  : never = never,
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
      app_role: ["admin", "teacher", "student"],
    },
  },
} as const
