export const paginate = async (model, filterQuery, options = {}, populateOptions = []) => {
  const page = parseInt(options.page, 10) || 1;
  const limit = parseInt(options.limit, 10) || 10;
  const skip = (page - 1) * limit;
  const sort = options.sort || { createdAt: -1 };

  let dbQuery = model.find(filterQuery).sort(sort).skip(skip).limit(limit);

  if (populateOptions.length > 0) {
    populateOptions.forEach((pop) => {
      dbQuery = dbQuery.populate(pop);
    });
  }

  const [items, totalItems] = await Promise.all([
    dbQuery.lean(),
    model.countDocuments(filterQuery),
  ]);

  const totalPages = Math.ceil(totalItems / limit);

  return {
    items,
    pagination: {
      page,
      limit,
      totalPages,
      totalItems,
    },
  };
};
