import { render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import PoseComponentView, { poseComponentRowView } from "./PoseComponentView.svelte";

/** The shared elevation axis authored by SRD. */
const ELEVATION: Record<string, unknown> = {
	bundle_id: "srd",
	component_id: "elevation",
	unit: "level_index",
	description: "Elevation expressed as a level index.",
	title: "Elevation",
};

/** The realistic minimal case: only the identity column authored. */
const MINIMAL: Record<string, unknown> = {
	component_id: "example/heading",
};

const link = (): string | undefined => undefined;

describe("poseComponentRowView", () => {
	it("titles the page from the merged title and keeps the component id as its ref", () => {
		const row = poseComponentRowView(ELEVATION, "/docs/srd/mechanics/pose-components/elevation", link);
		expect(row.title).toBe("Elevation");
		expect(row.ref).toBe("elevation");
		expect(row.kind_label).toBe("Pose component");
	});

	it("falls back to the raw ref when no title was merged in", () => {
		const { title: _dropped, ...withoutTitle } = ELEVATION;
		const row = poseComponentRowView(withoutTitle, undefined, link);
		expect(row.title).toBe("elevation");
	});

	it("shows the owning bundle field a real row carries", () => {
		const row = poseComponentRowView(ELEVATION, undefined, link);
		expect(row.fields.find((f) => f.label === "Owning bundle")?.value).toBe("srd");
	});

	it("shows the authored measurement unit", () => {
		const row = poseComponentRowView(ELEVATION, undefined, link);
		expect(row.fields.find((field) => field.label === "Unit")?.value).toBe("level_index");
	});

	it("renders sensibly for a row carrying only its identity column", () => {
		const row = poseComponentRowView(MINIMAL, undefined, link);
		expect(row.title).toBe("example/heading");
		expect(row.fields.find((f) => f.label === "Component ID")?.value).toBe(
			"example/heading",
		);
		expect(row.fields.find((f) => f.label === "Owning bundle")).toBeUndefined();
	});
});

describe("PoseComponentView", () => {
	const row = poseComponentRowView(ELEVATION, "/docs/srd/mechanics/pose-components/elevation", link);

	it("renders inline as a linked one-liner carrying the raw ref", () => {
		const { unmount } = render(PoseComponentView, { row, view: "inline" });
		expect(screen.getByRole("link", { name: "Elevation" })).toBeTruthy();
		expect(screen.getByText("elevation")).toBeTruthy();
		unmount();
	});

	it("renders compact as a card naming its kind", () => {
		const { unmount } = render(PoseComponentView, { row, view: "compact" });
		expect(screen.getAllByText(/Elevation/).length).toBeGreaterThan(0);
		expect(screen.getAllByText("Pose component").length).toBeGreaterThan(0);
		unmount();
	});

	it("renders full with its title and its fields", () => {
		const { unmount } = render(PoseComponentView, { row, view: "full", chrome: true });
		expect(screen.getAllByText(/Elevation/).length).toBeGreaterThan(0);
		expect(screen.getByText("Owning bundle")).toBeTruthy();
		unmount();
	});

	it("renders full for the minimal identity-only row without crashing", () => {
		const minimalRow = poseComponentRowView(MINIMAL, undefined, link);
		const { unmount } = render(PoseComponentView, {
			row: minimalRow,
			view: "full",
			chrome: false,
		});
		expect(screen.getByTestId("entry-heading-ref").textContent).toContain("example/heading");
		unmount();
	});

	it("shows the description in the header half and the fields in the details half", () => {
		const { unmount } = render(PoseComponentView, {
			row,
			view: "full",
			chrome: false,
			sections: { details: false },
		});
		expect(screen.getByText(/Elevation expressed as a level index/)).toBeTruthy();
		expect(screen.queryByText("Owning bundle")).toBeNull();
		unmount();

		render(PoseComponentView, { row, view: "full", chrome: false, sections: { header: false } });
		expect(screen.getByText("Owning bundle")).toBeTruthy();
		expect(screen.queryByText(/Elevation expressed as a level index/)).toBeNull();
	});
});
