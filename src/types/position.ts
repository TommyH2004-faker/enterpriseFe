export interface Position {
  id: string;
  code: string;
  name: string;
  description: string;
  departmentId?: string | null;
  departmentName?: string | null;
  isActive: boolean;
  employeeCount: number;
  createdDate: string;
}
export interface CreatePositionDTO {
  code: string;
  name: string;
  description: string;
  departmentId?: string | null;
}

export interface UpdatePositionDTO {
  id: string;
  code: string;
  name: string;
  description: string;
  departmentId?: string | null;
  isActive: boolean
}
 
export interface PositionResponse {
  isSuccess: boolean;
  statusCode: number;
  message: string;
  traceId: string;
  data: Position[];
  errors: string[];
}
 
export interface SinglePositionResponse {
  isSuccess: boolean;
  statusCode: number;
  message: string;
  traceId: string;
  data: Position;
  errors: string[];
}