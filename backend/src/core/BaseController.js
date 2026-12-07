export class BaseController {
    constructor(service) {
        this.service = service;
    }

    getAll = async (req, res) => {
        const items = await this.service.getAll(req.validated?.query);

        return res.status(200).json(items);
    };

    getById = async (req, res) => {
        const { id } = req.validated.params;

        const item = await this.service.getById(id);

        return res.status(200).json(item);
    };

    create = async (req, res) => {
        const item = await this.service.create(req.validated.body);

        return res.status(201).json(item);
    };

    update = async (req, res) => {
        const { id } = req.validated.params;

        const item = await this.service.update(id, req.validated.body);

        return res.status(200).json(item);
    };

    delete = async (req, res) => {
        const { id } = req.validated.params;

        await this.service.delete(id);

        return res.status(204).send();
    };
}
