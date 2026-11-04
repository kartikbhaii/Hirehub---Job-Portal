
import Image from "next/image";

interface SearchBarProps {
  query: string;
  onQueryChange: (value: string) => void;
}

const SearchBar = ({
  query,
  onQueryChange,
}: SearchBarProps) => {
  return (
    <section className="mx-auto w-10/12 rounded-md border border-gray-200 bg-white p-3 shadow-sm">
      <div className="flex flex-col gap-3 md:flex-row">
        <label className="flex min-w-0 flex-1 items-center gap-2">
          <Image
            src="/search-img.png"
            alt=""
            width={24}
            height={24}
            className="h-6 w-6"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Search jobs or companies"
            className="h-11 w-full text-gray-700 outline-none"
          />
        </label>
        
      </div>
    </section>
  );
};

export default SearchBar;