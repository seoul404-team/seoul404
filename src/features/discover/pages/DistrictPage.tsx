import { useParams } from "react-router";
import { District } from "../../places";

export function DistrictPage() {
  const { districtId } = useParams();
  return <District area={districtId ?? ""} />;
}
