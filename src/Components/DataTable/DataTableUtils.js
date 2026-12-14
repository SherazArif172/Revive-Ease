import { TableSkeleton } from "../Skeletons/Skeletons";

export const progressComponent = (columns = 5) => <TableSkeleton columns={columns} />;
