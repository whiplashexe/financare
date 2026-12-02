import { db } from "../../db/index.js";
import { findOwnedTemplate, withItems } from "../../utils/template.util.js";

export const getTemplate = async ({
  userId,
  templateId,
}: {
  userId: string;
  templateId: string;
}) => {
  const row = await findOwnedTemplate(userId, templateId);
  const [full] = await withItems(db, [row]);
  return full!;
};
