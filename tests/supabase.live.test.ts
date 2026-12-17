import { expect, it } from "vitest";
import { graphql } from "../src/shared/api/graphql";

// npm run test:supabase 로만 실행합니다. 테이블이나 테스트 계정이 필요 없습니다.
it.runIf(import.meta.env.MODE === "supabase")(
  "Supabase GraphQL 서버에서 루트 타입을 조회한다",
  async () => {
    const data = await graphql<{ __typename: string }>(
      "query Seoul404Health { __typename }",
    );
    expect(data.__typename).toBe("Query");
  },
  20_000,
);
