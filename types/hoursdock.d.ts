// HoursDock の型定義
// https://github.com/monou-jp/hoursdock

declare namespace HoursDock {
    type Status = 'open' | 'last' | 'before' | 'break' | 'after' | 'closed';
    type View = 'badge' | 'table' | 'calendar' | 'notice';
    type Preset = 'clinic' | 'shop' | 'office';

    interface Labels {
        open: string; last: string; before: string; break: string; after: string; closed: string;
        /** 例: '受付は{time}まで' */
        lastUntil: string;
        /** 例: '{time}まで診療' */
        closeUntil: string;
        /** 例: '次の診療: {date} {time}〜' */
        next: string;
        /** 例: 'まもなく受付終了（{time}まで）' */
        soon: string;
        colTime: string; mark: string; part: string; none: string;
        /** 例: '受付{time}まで' */
        lastNote: string;
        dayOpen: string; dayClosed: string; am: string; pm: string;
        /** 例: 'この先{days}日間は、通常どおり診療します' */
        noticeEmpty: string;
        /** 例: '{y}年{m}月' */
        calTitle: string;
        prevMonth: string; nextMonth: string;
        legendOpen: string; legendAm: string; legendPm: string; legendClosed: string;
    }

    interface Options {
        /** 例: '月火水金 9:00-12:00/11:30, 16:00-19:00/18:30; 木土 9:00-12:00/11:30' */
        hours?: string;
        /** 例: '日祝, 第2土曜, 12/29-1/3(年末年始)' */
        closed?: string;
        /** 例: '2026-12-30 9:00-11:00(臨時診療)' */
        open?: string;
        /** closed: 祝日は休み（既定） / normal: 祝日も曜日どおり */
        holidays?: 'closed' | 'normal';
        /** 公表データのない年は祝日法から計算した祝日を使う（既定 true） */
        holidayEstimate?: boolean;
        preset?: Preset;
        labels?: Partial<Labels>;
        detail?: boolean;
        /** 受付終了（終了）の何分前から「まもなく」を出すか。0 で出さない */
        soon?: number;
        /** notice: 何日先まで出すか（既定 60） */
        days?: number;
        /** calendar: 週の始まり（0: 日曜 / 1: 月曜） */
        weekStart?: 0 | 1;
        /** 構造化データ（JSON-LD）を <head> に入れる。基本情報を渡す */
        jsonld?: Record<string, unknown> | null;
        /** 休みの予定が入った .ics の URL */
        ics?: string;
        /** この語を件名に含む終日予定を休みにする（既定 '休'） */
        icsMatch?: string;
        /** false で標準の CSS を入れない */
        css?: boolean;
        /** CSP の nonce */
        cssNonce?: string;
        /** 表示を見直す間隔（ミリ秒、既定 20000） */
        interval?: number;
        /** テスト用: 現在時刻を返す関数 */
        now?: (() => Date) | null;
        onChange?: ((status: StatusResult, element: Element) => void) | null;
    }

    interface GlobalConfig extends Options {
        /** false で読み込み時の自動表示をしない */
        autoInit?: boolean;
    }

    interface StatusResult {
        status: Status;
        /** 受付できるか（status が open のとき true） */
        isOpen: boolean;
        /** 受付終了（終了）が近いか（soon を指定したときだけ） */
        soon: boolean;
        label: string;
        detail: string;
        /** 日本時間の日付 'YYYY-MM-DD' */
        date: string;
        weekday: string;
        /** 祝日名。祝日でなければ '' */
        holiday: string;
        /** 休みや臨時の時間の理由 */
        reason: string;
        /** 日付指定の休み・臨時の時間による日か */
        special: boolean;
        /** 例: '19:00'、'翌2:00' */
        closesAt: string;
        lastAt: string;
        next: { no: number; date: string; time: string; days: number } | null;
        /** 祝日の公表データがない日か */
        holidayDataMissing: boolean;
        /** 推計の祝日で判定しているか */
        holidayEstimated: boolean;
    }

    interface Times { from: string; to: string; last: string }

    interface Day {
        date: string; weekday: string; holiday: string; reason: string;
        special: boolean; irregular: boolean;
        times: { from: number; to: number; last: number | null }[];
    }

    interface MonthDay {
        date: string; day: number; weekday: string; w: number; holiday: string; reason: string;
        open: boolean; part: 'full' | 'am' | 'pm' | 'none'; irregular: boolean; times: Times[];
    }

    interface Upcoming {
        from: string; to: string; days: number; open: boolean; times: Times[]; reason: string; holiday: string;
    }

    interface Table {
        head: string[];
        rows: { from: string; to: string; last: string; cells: ('full' | 'part' | '')[] }[];
        notes: string[];
    }

    interface Schedule {
        options: Required<Options>;
        labels: Labels;
        status(date?: Date): StatusResult;
        day(date: number | string | Date): Day;
        upcoming(days?: number, date?: Date | string): Upcoming[];
        month(year: number, month: number): MonthDay[];
        table(): Table;
        jsonLd(base?: Record<string, unknown>, days?: number, date?: Date): Record<string, unknown>;
    }

    interface Dock {
        el: Element;
        view: View;
        schedule: Schedule;
        refresh(): void;
        destroy(): void;
    }

    interface ValidateResult {
        ok: boolean;
        errors: { field: string; message: string }[];
        warnings: { field: string; message: string }[];
    }
}

interface HoursDockStatic {
    version: string;
    presets: Record<HoursDock.Preset, HoursDock.Labels>;
    css: string;
    create(options: HoursDock.Options): HoursDock.Schedule;
    init(root?: ParentNode): (HoursDock.Dock | null)[];
    mount(element: Element, options?: HoursDock.Options): HoursDock.Dock;
    addHolidays(src: string | string[] | Record<string, string>): number;
    holidays(year: number): Record<string, string>;
    holiday(date: Date | string): string;
    validate(options: HoursDock.Options): HoursDock.ValidateResult;
    parseIcs(text: string, match?: string): { range: { from: number; to: number }; label: string }[];
}

declare const HoursDock: HoursDockStatic;

declare global {
    interface Window {
        HoursDock: HoursDockStatic;
        HOURSDOCK_CONFIG?: HoursDock.GlobalConfig;
    }
    interface HTMLElementEventMap {
        'hoursdock:change': CustomEvent<HoursDock.StatusResult>;
    }
}

export = HoursDock;
