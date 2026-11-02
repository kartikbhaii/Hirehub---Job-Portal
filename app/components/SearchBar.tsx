
import Image from "next/image";

interface SearchBarProps {
  query: string;
  location: string;
  jobType: string;
  onQueryChange: (value: string) => void;
  onLocationChange: (value: string) => void;
  onJobTypeChange: (value: string) => void;
}

const SearchBar = ({
  query,
  location,
  jobType,
  onQueryChange,
  onLocationChange,
  onJobTypeChange,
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
          <span className="sr-only">Search jobs</span>
          <input
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Search jobs or companies"
            className="h-11 w-full text-gray-700 outline-none"
          />
        </label>
        <label className="flex items-center">
          <span className="sr-only">Location</span>
          <input
            type="search"
            value={location}
            onChange={(event) => onLocationChange(event.target.value)}
            placeholder="Location"
            className="h-11 rounded border border-gray-200 px-3 text-gray-700 outline-none focus:border-blue-500"
          />
        </label>
        <label className="flex items-center">
          <span className="sr-only">Job type</span>
          <select
            value={jobType}
            onChange={(event) => onJobTypeChange(event.target.value)}
            className="h-11 rounded border border-gray-200 px-3 text-gray-700 outline-none focus:border-blue-500"
          >
            <option value="">All job types</option>
            <option value="Full-time">Full-time</option>
            <option value="Part-time">Part-time</option>
            <option value="Contract">Contract</option>
            <option value="Internship">Internship</option>
          </select>
        </label>
      </div>
    </section>
  );
};

export default SearchBar;