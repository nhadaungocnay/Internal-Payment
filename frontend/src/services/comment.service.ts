import { apiClient } from '@/lib/axios';

export interface CommentItem {
  id: string;
  Content: string;
  ReferenceModel: string;
  ReferenceID: string;
  AuthorID: string;
  Author?: {
    id: string;
    Username?: string;
    Email?: string;
    Employee?: {
      EmployeeName?: string;
      EmployeeCode?: string;
    };
  };
  Mentions?: string[];
  IsDeleted: boolean;
  CreatedAt: string;
}

export interface CreateCommentPayload {
  Content: string;
  ReferenceModel: string;
  ReferenceID: string;
  Mentions?: string[];
}

export const commentService = {
  async getComments(referenceModel: string, referenceId: string): Promise<CommentItem[]> {
    const res = await apiClient.get<CommentItem[]>('/v1/comments', {
      params: { referenceModel, referenceId },
    });
    return res.data;
  },

  async createComment(payload: CreateCommentPayload): Promise<CommentItem> {
    const res = await apiClient.post<CommentItem>('/v1/comments', payload);
    return res.data;
  },

  async deleteComment(id: string): Promise<CommentItem> {
    const res = await apiClient.delete<CommentItem>(`/v1/comments/${id}`);
    return res.data;
  },
};

export default commentService;
