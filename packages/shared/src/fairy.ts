// 페어리 키우기: 할 일을 하면 별사탕을 받고, 별사탕을 먹이면 자람. 나만 봄

export const PLAN_NAME_MAX = 24;
export const PLAN_STEPS_MAX = 8;
export const PLANS_MAX = 40;
/** 하루에 받을 수 있는 별사탕 */
export const CANDY_DAY_MAX = 8;
/** 처음 만났을 때 주는 별사탕. 다 먹이면 봉오리가 핌 */
export const CANDY_WELCOME = 3;

/** habit 되풀이하는 할 일 · event 날짜가 있는 일정 · goal 여러 단계로 나눈 목표 */
export type PlanKind = "habit" | "event" | "goal";
export type PlanStep = { name: string; done: boolean };
export type Plan = {
  id: string;
  kind: PlanKind;
  title: string;
  /** habit: 되풀이하는 요일 (0 일 ~ 6 토) */
  days: number[];
  /** event 는 그날, goal 은 마감일(없어도 됨) */
  day: string | null;
  /** event 의 시각 HH:MM */
  at: string | null;
  steps: PlanStep[];
  /** habit 이 보이는 첫날과 마지막 날 */
  since: string;
  until: string | null;
};
export type PlanInput = Omit<Plan, "id" | "since" | "until"> & { id?: string };
/** 그날 해냄 */
export type PlanCheck = { plan_id: string; day: string };

export type Fairy = {
  name: string;
  /** 지금까지 먹은 별사탕. 이만큼 자람 */
  fed: number;
  /** 아직 안 먹인 별사탕 */
  candies: number;
  room: string;
  wear: string;
  born: string;
  /** 마지막으로 먹은 때 */
  fed_at: string | null;
};

export interface FairyApi {
  /** 처음 부르면 만들어 줌. 오늘 걸음 목표를 채웠으면 별사탕도 같이 */
  getFairy(): Promise<Fairy>;
  /** 별사탕 하나 먹이기 */
  feedFairy(): Promise<Fairy>;
  saveFairy(v: Partial<Pick<Fairy, "name" | "room" | "wear">>): Promise<Fairy>;
  listPlans(): Promise<Plan[]>;
  listChecks(from: string, to: string): Promise<PlanCheck[]>;
  savePlan(p: PlanInput): Promise<Plan>;
  deletePlan(id: string): Promise<void>;
  /** 해냄 표시. 별사탕을 새로 받았으면 true (껐다 켜도 한 번만) */
  checkPlan(id: string, day: string, on: boolean): Promise<boolean>;
  checkStep(id: string, index: number, on: boolean): Promise<boolean>;
}
