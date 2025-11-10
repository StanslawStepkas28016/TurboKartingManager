import {
	ActionFunction,
	HeadersFunction,
	LoaderFunctionArgs,
	useFetcher,
	useLoaderData,
	useSearchParams
} from "react-router";
import {boundary} from "@shopify/shopify-app-react-router/server";
import {axiosInstance} from "../lib/axios";
import {ActionData, GokartsPaged} from "../types/types";
import {useMemo} from "react";
import {authenticate} from "../shopify.server";
import {useTranslation} from "react-i18next";

const defaultPageSize = "10";

export const loader = async ({request}: LoaderFunctionArgs) => {
	const url = new URL(request.url);
	const page = parseInt(url.searchParams.get("page") || "1");
	const pageSize = parseInt(url.searchParams.get("pageSize") || defaultPageSize);
	const sortByIsRiding = String(url.searchParams.get("sortByIsRiding") || "true");
	const searchTerm = String(url.searchParams.get("searchTerm") || "");

	try {
		const response = await axiosInstance
			.get("gokarts/dashboard", {
				params: {
					page: page,
					pageSize: pageSize,
					sortByIsRiding: sortByIsRiding,
					searchTerm: searchTerm
				}
			});

		console.log(response.data)

		return response.data as GokartsPaged;
	} catch (e) {
		console.error(e);
		return {
			items: [],
			page: 0,
			pageSize: 0,
			hasPreviousPage: false,
			hasNextPage: false,
			totalCount: -1
		} as GokartsPaged;
	}
};

export const action: ActionFunction = async ({request}) => {
	// Extract the session token from shopify's frontend to shopify's backend (implicitly added).
	await authenticate.admin(request);

	const authHeader = request.headers.get("Authorization");
	const sessionToken = authHeader?.replace("Bearer ", "");

	// Extract the idGokart from submitted useFetcher form data.
	const formData = await request.formData();
	const idGokart = formData.get("idGokart");

	try {
		const response = await axiosInstance
			.delete(`gokarts/${idGokart}`, {
				headers: {
					'Authorization': `Bearer ${sessionToken}`,
				}
			});

		return {
			success: true,
			message: response.data.message
		} as ActionData;
	} catch (e: any) {
		console.error(e);
		return {
			success: false,
			error: e.response.data.ExceptionMessage || "Failed to delete gokart."
		} as ActionData;
	}
};

export default function Index() {
	const data = useLoaderData<typeof loader>();
	const fetcher = useFetcher<ActionData>();
	const [searchParams, setSearchParams] = useSearchParams();

	const {t} = useTranslation();

	const handleDeleteGokart = async (idGokart: string) => {
		await fetcher.submit(
			{idGokart},
			{method: "delete"}
		);
	};

	const updateSearchParams = (updates: Record<string, string>) => {
		const newParams: Record<string, string> = {
			page: searchParams.get("page") || "1",
			pageSize: searchParams.get("pageSize") || defaultPageSize,
			sortByIsRiding: searchParams.get("sortByIsRiding") || "true",
			searchTerm: searchParams.get("searchTerm") || "",
			...updates
		};
		setSearchParams(newParams);
	};

	const handleNextPage = () => {
		updateSearchParams({page: String(data.page + 1)});
	}

	const handlePreviousPage = () => {
		updateSearchParams({page: String(data.page - 1)});
	}

	// @ts-ignore
	const handleSortChange = (event) => {
		updateSearchParams({
			page: String(data.page),
			sortByIsRiding: event.currentTarget?.values || "true"
		});
	}

	const debounceAndSearch = useMemo(() => {
		let timeoutId: NodeJS.Timeout;

		// @ts-ignore
		return (event) => {
			const searchTerm = event.currentTarget.value;

			clearTimeout(timeoutId);

			timeoutId = setTimeout(() => {
				updateSearchParams({
					page: "1",
					searchTerm: searchTerm
				});
			}, 500);
		}
	}, []);


	return (
		<s-page heading={t("App.see-all-gokarts-crumb")}>
			<s-section heading={t("Shared.instructions")}>
				{t("SeeAllGokarts.instructions")}
			</s-section>

			{
				(data.totalCount===(-1)) ? (
						<s-banner heading={t("Shared.server-error")} tone="critical">{t("Shared.server-error")}</s-banner>
					)
					:(
						<s-table
							paginate={true}
							hasNextPage={data.hasNextPage}
							hasPreviousPage={data.hasPreviousPage}
							onNextPage={handleNextPage}
							onPreviousPage={handlePreviousPage}
							loading={fetcher.state==="loading"}
							variant="auto"
						>
							<s-grid slot="filters" gap="small-200" gridTemplateColumns="1fr auto">
								<s-text-field
									label="Search puzzles"
									labelAccessibilityVisibility="exclusive"
									placeholder={t("SeeAllGokarts.search")}
									minLength={3}
									maxLength={50}
									icon="search"
									value={searchParams.get("searchTerm") || ""}
									onInput={debounceAndSearch}
								/>
								<s-button
									icon="sort"
									variant="secondary"
									accessibilityLabel="Sort"
									interestFor="sort-tooltip"
									commandFor="sort-actions"
								/>
								<s-tooltip id="sort-tooltip">
									<s-text>{t("SeeAllGokarts.order-by")}</s-text>
								</s-tooltip>
								<s-popover id="sort-actions">
									<s-stack gap="none">
										<s-box padding="small">
											<s-choice-list
												label={t("SeeAllGokarts.order-by")}
												name="Order by"
												onChange={handleSortChange}
											>
												<s-choice
													selected
													value="true"
												>
													{t("SeeAllGokarts.gokart-on-track")}                                                </s-choice>
												<s-choice
													value="false"
												>
													{t("SeeAllGokarts.gokart-off-track")}                                                </s-choice>
											</s-choice-list>
										</s-box>
									</s-stack>
								</s-popover>
							</s-grid>
							<s-table-header-row>
								<s-table-header>{t("SeeAllGokarts.gokart-number")}</s-table-header>
								<s-table-header>{t("SeeAllGokarts.gokart-horsepower")}</s-table-header>
								<s-table-header>{t("SeeAllGokarts.gokart-ride-time")}</s-table-header>
								<s-table-header>{t("SeeAllGokarts.gokart-ride-start-time")}</s-table-header>
								<s-table-header>{t("SeeAllGokarts.gokart-is-riding")}</s-table-header>
								<s-table-header>{t("SeeAllGokarts.gokart-additional-note")}</s-table-header>
								<s-table-header>{t("SeeAllGokarts.gokart-action")}</s-table-header>
							</s-table-header-row>
							<s-table-body>
								{data.items.map(item => (
									<s-table-row key={item.idGokart}>
										<s-table-cell>{item.number}</s-table-cell>
										<s-table-cell>{item.horsePower}</s-table-cell>
										<s-table-cell>{item.rideTime}</s-table-cell>
										<s-table-cell>{item.rideStartTime}</s-table-cell>
										<s-table-cell>{item.isRiding ? (
											<s-badge tone="success">{t("SeeAllGokarts.gokart-on-track")}</s-badge>):(
											<s-badge tone="critical">{t("SeeAllGokarts.gokart-off-track")}</s-badge>)}
										</s-table-cell>
										<s-table-cell>{item.additionalNote}</s-table-cell>
										<s-table-cell>
											<s-button
												icon="delete"
												accessibilityLabel="delete"
												disabled={!item.isRiding}
												commandFor={`delete-modal-${item.idGokart}`}
												command="--show"
											/>
											<s-modal id={`delete-modal-${item.idGokart}`} heading="Delete gokart?">
												<s-stack gap="base">
													<s-text>Are you sure you want to delete this gokart?</s-text>
												</s-stack>
												<s-button
													slot="primary-action"
													variant="primary"
													tone="critical"
													commandFor={`delete-modal-${item.idGokart}`}
													command="--hide"
													onClick={() => handleDeleteGokart(item.idGokart)}
												>
													Delete
												</s-button>
												<s-button
													slot="secondary-actions"
													variant="secondary"
													commandFor={`delete-modal-${item.idGokart}`}
													command="--hide"
												>
													Cancel
												</s-button>
											</s-modal>
										</s-table-cell>
									</s-table-row>
								))}
							</s-table-body>
						</s-table>
					)
			}

			{
				data.totalCount===0 && (
					<s-box paddingBlockStart="large">
						<s-banner heading={t("SeeAllGokarts.information")} tone="info" dismissible>
							{t("SeeAllGokarts.information-pt-1")} <b>
							<s-link href="/app/add-a-gokart">{t("SeeAllGokarts.information-pt-2")}</s-link>
						</b>.
						</s-banner>
					</s-box>
				)
			}
		</s-page>
	);
}

export const headers: HeadersFunction = (headersArgs) => {
	return boundary.headers(headersArgs);
};
