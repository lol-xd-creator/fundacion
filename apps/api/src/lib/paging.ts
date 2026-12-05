import type { ListQuery } from '@fundacion/shared';

export const pageArgs = ({ page, pageSize }: ListQuery) => ({
  skip: (page - 1) * pageSize,
  take: pageSize,
});
