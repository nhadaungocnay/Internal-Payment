import { apiClient } from '@/lib/axios';

export interface AttachmentItem {
  id: string;
  FileName: string;
  FileExtension: string;
  MimeType: string;
  FileSize: number;
  StoragePath: string;
  ReferenceModel?: string;
  ReferenceID?: string;
  UploadedBy: string;
  CreatedAt: string;
  UpdatedAt: string;
}

export const attachmentService = {
  async getAttachmentsByRef(
    referenceModel: string,
    referenceId: string,
  ): Promise<AttachmentItem[]> {
    const res = await apiClient.get<AttachmentItem[]>('/v1/attachments', {
      params: { referenceModel, referenceId },
    });
    return res.data;
  },

  async uploadAttachment(
    file: File,
    referenceModel?: string,
    referenceId?: string,
  ): Promise<AttachmentItem> {
    const formData = new FormData();
    formData.append('file', file);
    if (referenceModel) {
      formData.append('ReferenceModel', referenceModel);
    }
    if (referenceId) {
      formData.append('ReferenceID', referenceId);
    }

    const res = await apiClient.post<AttachmentItem>(
      '/v1/attachments/upload',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      },
    );
    return res.data;
  },

  async downloadAttachment(id: string, fileName: string = 'download'): Promise<void> {
    const res = await apiClient.get(`/v1/attachments/${id}/download`, {
      responseType: 'blob',
    });

    const contentType = (res.headers['content-type'] as string) || 'application/octet-stream';
    const blob = new Blob([res.data], {
      type: contentType,
    });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  async deleteAttachment(id: string): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.delete<{ success: boolean; message: string }>(
      `/v1/attachments/${id}`,
    );
    return res.data;
  },
};

export default attachmentService;
