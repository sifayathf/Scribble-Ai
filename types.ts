
export interface Notebook {
  id: string;
  title: string;
  color: string;
  createdAt: number;
  order: number;
}

export interface Page {
  id: string;
  notebookId: string;
  title: string;
  content: string;
  updatedAt: number;
  order: number;
}

export type ViewState = 'notebooks' | 'pages' | 'editor';
