import Link from "next/link";

type TableProps = {
  title: string;
  addHref: string;
  addLabel: string;
  columns: string[];
  rows: { id: number; href: string; cells: string[] }[];
};

/** A page heading, an add button and a list whose first column links to each item. */
export function Table({ title, addHref, addLabel, columns, rows }: TableProps) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <Link
          href={addHref}
          className="rounded bg-green-700 px-4 py-2 font-medium text-white hover:bg-green-800"
        >
          {addLabel}
        </Link>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-gray-500">
              {columns.map((column) => (
                <th key={column} scope="col" className="py-2 pr-4">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ id, href, cells: [first, ...rest] }) => (
              <tr key={id} className="border-b border-gray-300 dark:border-gray-700">
                <th scope="row" className="py-2 pr-4 font-normal">
                  <Link href={href} className="underline">
                    {first}
                  </Link>
                </th>
                {rest.map((cell, index) => (
                  <td key={index} className="py-2 pr-4">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
