// Базовые типы
export interface BaseRecord {
  _id: string;
  _ctime?: string;
  _mtime?: string;
  [key: string]: any;
}

// Справочник подразделений
export interface Division extends BaseRecord {
  name: string;
  code?: string;
  address?: string;
  phone?: string;
}

// Справочник вопросов
export interface Question extends BaseRecord {
  name: string;
  category?: string;
  weight?: number;
}

// Регистрация (основная таблица)
export interface Registration extends BaseRecord {
  подразделение?: string;
  подразделение_data?: Division;
  вопрос?: string;
  вопрос_data?: Question;
  status?: "new" | "processing" | "completed";
  created_at?: string;
  comments?: string;
}

// Список рассылки
export interface MailingList extends BaseRecord {
  email: string;
  registration_id?: string;
  registration_data?: Registration;
  sent_at?: string;
  status?: "pending" | "sent" | "failed";
}

// Полные данные со связями
export interface StructuredData {
  metadata: {
    last_update: string;
    tables_count: number;
    relations_config: Record<string, any>;
  };
  data: {
    "Богданович ОА"?: BaseRecord[];
    "Скворцова ОН"?: BaseRecord[];
    Регистрация?: Registration[];
    "Список рассылки"?: MailingList[];
    "Справочник вопросы"?: Question[];
    "Справочник подразделения"?: Division[];
  };
}

// Статистика
export interface DashboardStats {
  total_registrations: number;
  total_questions: number;
  total_divisions: number;
  registrations_by_division: Record<string, number>;
  popular_questions: Array<{ question: string; count: number }>;
  status_distribution: Record<string, number>;
}
